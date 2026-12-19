import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, test } from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/skillswap_backend_test';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough-to-pass-validation';
process.env.JWT_EXPIRES_IN = '1d';

const [
  { app },
  mongooseModule,
  { default: User },
  { default: Skill },
  { default: ExchangeRequest },
  { emailConfigured },
  { createAccessToken, SESSION_COOKIE_NAME },
] = await Promise.all([
  import('../src/app.js'),
  import('mongoose'),
  import('../src/models/User.js'),
  import('../src/models/Skill.js'),
  import('../src/models/ExchangeRequest.js'),
  import('../src/utils/passwordResetEmail.js'),
  import('../src/utils/auth.js'),
]);

const mongoose = mongooseModule.default;
const sessionCookie = (response) => {
  const cookie = response.headers['set-cookie']?.find((value) => value.startsWith('skillswap_session='));
  assert.ok(cookie, 'authentication response should set the session cookie');
  return cookie.split(';', 1)[0];
};
const authHeaders = (cookie) => ({ cookie, origin: process.env.CLIENT_ORIGIN });

before(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Skill.init(), ExchangeRequest.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('backend API works against MongoDB with authentication and owner authorization', async () => {
  const health = await request(app).get('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.status, 'ok');
  assert.equal(health.body.database, 'connected');

  const readiness = await request(app).get('/api/health/ready');
  assert.equal(readiness.status, 200);
  assert.equal(readiness.body.status, 'ready');

  const anonymousSession = await request(app).get('/api/auth/me');
  assert.equal(anonymousSession.status, 200);
  assert.equal(anonymousSession.body.user, null);
  const invalidSession = await request(app)
    .get('/api/auth/me')
    .set('Cookie', 'skillswap_session=invalid');
  assert.equal(invalidSession.status, 200);
  assert.equal(invalidSession.body.user, null);
  assert.match(invalidSession.headers['set-cookie'][0], /Max-Age=0|Expires=Thu, 01 Jan 1970/i);

  const invalidRegistration = await request(app).post('/api/auth/register').send({
    name: 'A',
    email: 'not-an-email',
    password: 'short',
  });
  assert.equal(invalidRegistration.status, 400);

  const malformedJson = await request(app)
    .post('/api/auth/register')
    .set('content-type', 'application/json')
    .send('{');
  assert.equal(malformedJson.status, 400);
  assert.equal(malformedJson.body.message, 'Invalid JSON request body');

  const ownerRegistration = await request(app).post('/api/auth/register').send({
    name: 'Skill Owner',
    email: 'owner@example.test',
    password: 'owner-password-123',
    role: 'admin',
  });
  assert.equal(ownerRegistration.status, 201);
  assert.equal(ownerRegistration.body.user.role, 'user');
  assert.equal('password' in ownerRegistration.body.user, false);
  assert.equal('token' in ownerRegistration.body, false);
  const registrationCookie = ownerRegistration.headers['set-cookie'].find((value) => value.startsWith('skillswap_session='));
  assert.match(registrationCookie, /HttpOnly/i);
  assert.match(registrationCookie, /SameSite=Lax/i);
  assert.match(registrationCookie, /Path=\/api/i);
  assert.doesNotMatch(registrationCookie, /Secure/i);
  const ownerToken = sessionCookie(ownerRegistration);
  const ownerId = ownerRegistration.body.user.id;
  assert.deepEqual(ownerRegistration.body.user.notificationPreferences, {
    newExchangeRequests: true,
    requestResponses: true,
    newMemberSuggestions: false,
  });

  const unauthorizedPreferences = await request(app).get('/api/users/me/notification-preferences');
  assert.equal(unauthorizedPreferences.status, 401);
  const crossOriginUpdate = await request(app)
    .patch('/api/users/me')
    .set(authHeaders(ownerToken))
    .set('Origin', 'https://attacker.example')
    .send({ name: 'Unexpected change' });
  assert.equal(crossOriginUpdate.status, 403);
  const invalidPreference = await request(app)
    .patch('/api/users/me/notification-preferences')
    .set(authHeaders(ownerToken))
    .send({ newExchangeRequests: 'yes' });
  assert.equal(invalidPreference.status, 400);
  const emptyPreferenceUpdate = await request(app)
    .patch('/api/users/me/notification-preferences')
    .set(authHeaders(ownerToken))
    .send({});
  assert.equal(emptyPreferenceUpdate.status, 400);
  const preferenceUpdate = await request(app)
    .patch('/api/users/me/notification-preferences')
    .set(authHeaders(ownerToken))
    .send({ newExchangeRequests: false, newMemberSuggestions: true });
  assert.equal(preferenceUpdate.status, 200);
  assert.deepEqual(preferenceUpdate.body.preferences, {
    newExchangeRequests: false,
    requestResponses: true,
    newMemberSuggestions: true,
  });
  const storedPreferences = await User.findById(ownerId).select('notificationPreferences');
  assert.deepEqual(storedPreferences.notificationPreferences.toObject(), preferenceUpdate.body.preferences);

  const publicMembers = await request(app).get('/api/users/public');
  assert.equal(publicMembers.status, 200);
  assert.equal(publicMembers.body.total, 1);
  assert.equal(publicMembers.body.users[0].id, ownerId);
  assert.equal('email' in publicMembers.body.users[0], false);

  const storedOwner = await User.findById(ownerId).select('+password');
  assert.notEqual(storedOwner.password, 'owner-password-123');
  assert.equal(await (await import('bcryptjs')).compare('owner-password-123', storedOwner.password), true);

  const duplicateRegistration = await request(app).post('/api/auth/register').send({
    name: 'Duplicate Owner',
    email: 'OWNER@example.test',
    password: 'owner-password-123',
  });
  assert.equal(duplicateRegistration.status, 409);

  const invalidLogin = await request(app).post('/api/auth/login').send({
    email: 'owner@example.test',
    password: 'wrong-password-123',
  });
  assert.equal(invalidLogin.status, 401);

  const login = await request(app).post('/api/auth/login').send({
    email: 'owner@example.test',
    password: 'owner-password-123',
  });
  assert.equal(login.status, 200);
  assert.equal('token' in login.body, false);
  const loginCookie = login.headers['set-cookie'].find((value) => value.startsWith('skillswap_session='));
  assert.match(loginCookie, /HttpOnly/i);
  const loginSession = sessionCookie(login);
  const restoredSession = await request(app).get('/api/auth/me').set(authHeaders(loginSession));
  assert.equal(restoredSession.status, 200);
  assert.equal(restoredSession.body.user.id, ownerId);

  const protectedWithoutToken = await request(app).get('/api/users/me');
  assert.equal(protectedWithoutToken.status, 401);
  const bearerOnly = await request(app).get('/api/users/me').set('Authorization', 'Bearer invalid');
  assert.equal(bearerOnly.status, 401);

  const profileUpdate = await request(app)
    .patch('/api/users/me')
    .set(authHeaders(ownerToken))
    .send({ name: 'Updated Owner', location: 'Pune, India', bio: 'Teaching web development to learners.' });
  assert.equal(profileUpdate.status, 200);
  assert.equal(profileUpdate.body.user.name, 'Updated Owner');
  assert.equal(profileUpdate.body.user.location, 'Pune, India');
  const currentProfile = await request(app).get('/api/users/me').set(authHeaders(ownerToken));
  assert.equal(currentProfile.body.user.name, 'Updated Owner');

  const emptyProfileUpdate = await request(app)
    .patch('/api/users/me')
    .set(authHeaders(ownerToken))
    .send({});
  assert.equal(emptyProfileUpdate.status, 400);

  const firstSkill = await request(app)
    .post('/api/skills')
    .set(authHeaders(ownerToken))
    .send({
      title: 'React mentoring',
      category: 'Development',
      level: 'Advanced',
      description: 'One-on-one React and TypeScript mentoring for developers.',
    });
  assert.equal(firstSkill.status, 201);
  const firstSkillId = firstSkill.body.skill.id;
  const editedSkill = await request(app)
    .patch(`/api/skills/${firstSkillId}`)
    .set(authHeaders(ownerToken))
    .send({
      title: 'React and TypeScript mentoring',
      category: 'Development',
      level: 'Advanced',
      description: 'One-on-one React and TypeScript mentoring for developers.',
    });
  assert.equal(editedSkill.status, 200);
  assert.equal(editedSkill.body.skill.title, 'React and TypeScript mentoring');

  const secondSkill = await request(app)
    .post('/api/skills')
    .set(authHeaders(ownerToken))
    .send({
      title: 'Guitar lessons',
      category: 'Music',
      level: 'Beginner',
      description: 'Learn foundational guitar chords and songs with guided practice.',
    });
  assert.equal(secondSkill.status, 201);
  const secondSkillId = secondSkill.body.skill.id;

  const ownerNameSearch = await request(app).get('/api/skills?search=Updated%20Owner');
  assert.equal(ownerNameSearch.status, 200);
  assert.equal(ownerNameSearch.body.skills.length, 2);

  const publicStats = await request(app).get('/api/stats');
  assert.equal(publicStats.status, 200);
  assert.equal(publicStats.body.memberCount, 1);
  assert.equal(publicStats.body.skillCount, 2);

  const listedSkills = await request(app).get('/api/skills?search=REACT&category=Development&level=Advanced');
  assert.equal(listedSkills.status, 200);
  assert.equal(listedSkills.body.skills.length, 1);
  assert.equal(listedSkills.body.skills[0].id, firstSkillId);

  const invalidFilter = await request(app).get('/api/skills?category=Anything');
  assert.equal(invalidFilter.status, 400);

  const ownSkills = await request(app).get('/api/skills/mine').set(authHeaders(ownerToken));
  assert.equal(ownSkills.body.skills.length, 2);
  const emptyDashboard = await request(app).get('/api/dashboard').set(authHeaders(ownerToken));
  assert.equal(emptyDashboard.status, 200);
  assert.deepEqual(emptyDashboard.body.recentActivity, []);

  const learnerRegistration = await request(app).post('/api/auth/register').send({
    name: 'Skill Learner',
    email: 'learner@example.test',
    password: 'learner-password-123',
  });
  const learnerSession = sessionCookie(learnerRegistration);
  const adminUser = await User.create({
    name: 'Platform Admin',
    email: 'admin@example.test',
    password: 'admin-password-123',
    role: 'admin',
  });
  const anonymousAdminStats = await request(app).get('/api/admin/dashboard');
  assert.equal(anonymousAdminStats.status, 401);
  const invalidAdminLogin = await request(app).post('/api/admin/auth/login').send({
    email: 'admin@example.test',
    password: 'invalid-admin-password',
  });
  assert.equal(invalidAdminLogin.status, 401);
  assert.equal(invalidAdminLogin.headers['set-cookie'], undefined);
  const regularUserAdminLogin = await request(app).post('/api/admin/auth/login').send({
    email: 'owner@example.test',
    password: 'owner-password-123',
  });
  assert.equal(regularUserAdminLogin.status, 403);
  assert.equal(regularUserAdminLogin.headers['set-cookie'], undefined);
  const adminLogin = await request(app).post('/api/admin/auth/login').send({
    email: 'admin@example.test',
    password: 'admin-password-123',
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.user.role, 'admin');
  assert.equal('token' in adminLogin.body, false);
  const adminToken = sessionCookie(adminLogin);
  assert.match(adminLogin.headers['set-cookie'].find((value) => value.startsWith('skillswap_session=')), /HttpOnly/i);
  const adminSession = await request(app).get('/api/admin/auth/me').set(authHeaders(adminToken));
  assert.equal(adminSession.status, 200);
  assert.equal(adminSession.body.user.id, adminUser.id);
  const regularUserAdminApi = await request(app)
    .get('/api/admin/dashboard')
    .set(authHeaders(ownerToken));
  assert.equal(regularUserAdminApi.status, 403);

  const initialAdminStats = await request(app)
    .get('/api/admin/dashboard')
    .set(authHeaders(adminToken));
  assert.equal(initialAdminStats.status, 200);
  assert.deepEqual(initialAdminStats.body.stats, {
    totalUsers: 3,
    activeUsers: 3,
    listedSkills: 2,
    archivedSkills: 0,
    totalRequests: 0,
    pendingRequests: 0,
    acceptedRequests: 0,
    rejectedRequests: 0,
  });
  const adminUserSearch = await request(app)
    .get('/api/admin/users?search=learner%40example.test&status=active&page=1&limit=1')
    .set(authHeaders(adminToken));
  assert.equal(adminUserSearch.status, 200);
  assert.equal(adminUserSearch.body.items.length, 1);
  assert.equal(adminUserSearch.body.items[0].id, learnerRegistration.body.user.id);
  assert.equal(adminUserSearch.body.pagination.total, 1);
  const adminUserDetails = await request(app)
    .get(`/api/admin/users/${learnerRegistration.body.user.id}`)
    .set(authHeaders(adminToken));
  assert.equal(adminUserDetails.status, 200);
  assert.equal(adminUserDetails.body.user.email, 'learner@example.test');
  const invalidAdminPagination = await request(app)
    .get('/api/admin/users?limit=101')
    .set(authHeaders(adminToken));
  assert.equal(invalidAdminPagination.status, 400);
  const adminSkillSearch = await request(app)
    .get('/api/admin/skills?search=React&status=listed')
    .set(authHeaders(adminToken));
  assert.equal(adminSkillSearch.status, 200);
  assert.equal(adminSkillSearch.body.items.length, 1);
  assert.equal(adminSkillSearch.body.items[0].owner.email, 'owner@example.test');

  const deniedEdit = await request(app)
    .patch(`/api/skills/${firstSkillId}`)
    .set(authHeaders(learnerSession))
    .send({
      title: 'Updated mentoring',
      category: 'Development',
      level: 'Intermediate',
      description: 'A revised description with enough detail for a learner.',
    });
  assert.equal(deniedEdit.status, 404);
  const learner = await User.findOne({ email: 'learner@example.test' });
  const learnerLogin = await request(app).post('/api/auth/login').send({
    email: 'learner@example.test',
    password: 'learner-password-123',
  });
  const learnerToken = sessionCookie(learnerLogin);

  const requestCreated = await request(app)
    .post('/api/requests')
    .set(authHeaders(learnerToken))
    .send({ skillId: firstSkillId, message: 'I would like to learn React from you.' });
  assert.equal(requestCreated.status, 201);
  const requestId = requestCreated.body.request.id;
  const pendingDashboard = await request(app).get('/api/dashboard').set(authHeaders(ownerToken));
  assert.equal(pendingDashboard.status, 200);
  assert.equal(pendingDashboard.body.recentActivity.length, 1);
  assert.equal(pendingDashboard.body.recentActivity[0].id, requestId);
  assert.equal(pendingDashboard.body.recentActivity[0].status, 'pending');
  assert.equal(pendingDashboard.body.recentActivity[0].direction, 'incoming');
  assert.equal(pendingDashboard.body.recentActivity[0].skill.title, 'React and TypeScript mentoring');
  assert.equal(pendingDashboard.body.recentActivity[0].otherUser.name, 'Skill Learner');
  const adminPendingRequests = await request(app)
    .get('/api/admin/requests?status=pending')
    .set(authHeaders(adminToken));
  assert.equal(adminPendingRequests.status, 200);
  assert.equal(adminPendingRequests.body.items.length, 1);
  assert.equal(adminPendingRequests.body.items[0].requester.name, 'Skill Learner');
  const adminRequestDecisionAttempt = await request(app)
    .patch(`/api/admin/requests/${requestId}/status`)
    .set(authHeaders(adminToken))
    .send({ status: 'accepted' });
  assert.equal(adminRequestDecisionAttempt.status, 404);
  const regularUserAdminRequests = await request(app)
    .get('/api/admin/requests')
    .set(authHeaders(learnerToken));
  assert.equal(regularUserAdminRequests.status, 403);

  const duplicateRequest = await request(app)
    .post('/api/requests')
    .set(authHeaders(learnerToken))
    .send({ skillId: firstSkillId, message: 'I would like to learn React from you.' });
  assert.equal(duplicateRequest.status, 409);

  const incomingRequests = await request(app)
    .get('/api/requests?direction=incoming')
    .set(authHeaders(ownerToken));
  assert.equal(incomingRequests.status, 200);
  assert.equal(incomingRequests.body.requests[0].direction, 'incoming');
  assert.equal(incomingRequests.body.requests[0].otherUser.name, 'Skill Learner');
  assert.equal(incomingRequests.body.requests[0].skill.title, 'React and TypeScript mentoring');

  const unauthorizedResponse = await request(app)
    .patch(`/api/requests/${requestId}/status`)
    .set(authHeaders(learnerToken))
    .send({ status: 'accepted' });
  assert.equal(unauthorizedResponse.status, 404);

  const acceptedRequest = await request(app)
    .patch(`/api/requests/${requestId}/status`)
    .set(authHeaders(ownerToken))
    .send({ status: 'accepted' });
  assert.equal(acceptedRequest.status, 200);
  assert.equal(acceptedRequest.body.request.status, 'accepted');
  const acceptedDashboard = await request(app).get('/api/dashboard').set(authHeaders(ownerToken));
  assert.equal(acceptedDashboard.body.recentActivity[0].id, requestId);
  assert.equal(acceptedDashboard.body.recentActivity[0].status, 'accepted');
  const acceptedAdminRequests = await request(app)
    .get('/api/admin/requests?status=accepted')
    .set(authHeaders(adminToken));
  assert.equal(acceptedAdminRequests.status, 200);
  assert.equal(acceptedAdminRequests.body.pagination.total, 1);

  const repeatedResponse = await request(app)
    .patch(`/api/requests/${requestId}/status`)
    .set(authHeaders(ownerToken))
    .send({ status: 'rejected' });
  assert.equal(repeatedResponse.status, 409);

  const secondRequest = await request(app)
    .post('/api/requests')
    .set(authHeaders(learnerToken))
    .send({ skillId: secondSkillId, message: 'I would like to start learning guitar.' });
  assert.equal(secondRequest.status, 201);
  const deniedArchive = await request(app)
    .delete(`/api/skills/${secondSkillId}`)
    .set(authHeaders(learnerToken));
  assert.equal(deniedArchive.status, 404);

  const archivedSkill = await request(app)
    .patch(`/api/admin/skills/${secondSkillId}/archive`)
    .set(authHeaders(adminToken));
  assert.equal(archivedSkill.status, 200);
  assert.equal(archivedSkill.body.pendingRequestsClosed, 1);
  assert.equal(archivedSkill.body.skill.id, secondSkillId);
  assert.ok((await Skill.findById(secondSkillId)).archivedAt);
  const closedPendingRequest = await ExchangeRequest.findById(secondRequest.body.request.id);
  assert.equal(closedPendingRequest.status, 'rejected');
  assert.equal(closedPendingRequest.resolutionReason, 'skill_archived');
  assert.equal(await ExchangeRequest.countDocuments({ skillId: secondSkillId }), 1);
  const archivedSkillDetails = await request(app).get(`/api/skills/${secondSkillId}`);
  assert.equal(archivedSkillDetails.status, 404);
  const archivedSkillSearch = await request(app).get('/api/skills?search=Guitar');
  assert.equal(archivedSkillSearch.body.skills.length, 0);
  const activeOwnerSkills = await request(app).get('/api/skills/mine').set(authHeaders(ownerToken));
  assert.equal(activeOwnerSkills.body.skills.length, 1);
  const requestForArchivedSkill = await request(app)
    .post('/api/requests')
    .set(authHeaders(learnerToken))
    .send({ skillId: secondSkillId, message: 'I would still like to learn guitar.' });
  assert.equal(requestForArchivedSkill.status, 404);
  const statsAfterArchive = await request(app).get('/api/stats');
  assert.equal(statsAfterArchive.body.skillCount, 1);

  const repeatRequest = await request(app)
    .post('/api/requests')
    .set(authHeaders(learnerToken))
    .send({ skillId: firstSkillId, message: 'I would like another React learning session.' });
  assert.equal(repeatRequest.status, 201);
  const rejectedRequest = await request(app)
    .patch(`/api/requests/${repeatRequest.body.request.id}/status`)
    .set(authHeaders(ownerToken))
    .send({ status: 'rejected' });
  assert.equal(rejectedRequest.status, 200);
  assert.equal(rejectedRequest.body.request.status, 'rejected');
  const rejectedDashboard = await request(app).get('/api/dashboard').set(authHeaders(ownerToken));
  const rejectedActivity = rejectedDashboard.body.recentActivity.find(
    (activity) => activity.id === repeatRequest.body.request.id
  );
  assert.equal(rejectedActivity.status, 'rejected');
  const rejectedAdminRequests = await request(app)
    .get('/api/admin/requests?status=rejected')
    .set(authHeaders(adminToken));
  assert.equal(rejectedAdminRequests.status, 200);
  assert.equal(rejectedAdminRequests.body.pagination.total, 2);

  const dashboard = await request(app).get('/api/dashboard').set(authHeaders(ownerToken));
  assert.equal(dashboard.status, 200);
  assert.equal(dashboard.body.stats.skillsTaught, 1);
  assert.equal(dashboard.body.stats.activeExchanges, 1);

  const concurrentRequest = await request(app)
    .post('/api/requests')
    .set(authHeaders(learnerToken))
    .send({ skillId: firstSkillId, message: 'I would like to try a session with you.' });
  assert.equal(concurrentRequest.status, 201);
  const decisionResponses = await Promise.all([
    request(app)
      .patch(`/api/requests/${concurrentRequest.body.request.id}/status`)
      .set(authHeaders(ownerToken))
      .send({ status: 'accepted' }),
    request(app)
      .patch(`/api/requests/${concurrentRequest.body.request.id}/status`)
      .set(authHeaders(ownerToken))
      .send({ status: 'rejected' }),
  ]);
  assert.deepEqual(decisionResponses.map((response) => response.status).sort(), [200, 409]);
  const savedConcurrentRequest = await ExchangeRequest.findById(concurrentRequest.body.request.id);
  const winningDecision = decisionResponses.find((response) => response.status === 200);
  assert.equal(savedConcurrentRequest.status, winningDecision.body.request.status);

  const archivedHistorySkill = await request(app)
    .delete(`/api/skills/${firstSkillId}`)
    .set(authHeaders(ownerToken));
  assert.equal(archivedHistorySkill.status, 200);
  assert.equal(archivedHistorySkill.body.pendingRequestsClosed, 0);
  const preservedHistory = await ExchangeRequest.find({ skillId: firstSkillId }).sort({ createdAt: 1 });
  assert.equal(preservedHistory.length, 3);
  assert.deepEqual(preservedHistory.slice(0, 2).map((item) => item.status), ['accepted', 'rejected']);
  assert.ok(preservedHistory.every((item) => item.resolutionReason === null));
  assert.ok((await Skill.findById(firstSkillId)).archivedAt);
  const finalAdminStats = await request(app)
    .get('/api/admin/dashboard')
    .set(authHeaders(adminToken));
  assert.equal(finalAdminStats.body.stats.totalUsers, 3);
  assert.equal(finalAdminStats.body.stats.activeUsers, 3);
  assert.equal(finalAdminStats.body.stats.listedSkills, 0);
  assert.equal(finalAdminStats.body.stats.archivedSkills, 2);
  assert.equal(finalAdminStats.body.stats.totalRequests, 4);
  assert.equal(finalAdminStats.body.stats.pendingRequests, 0);
  assert.equal(finalAdminStats.body.stats.acceptedRequests, 1 + Number(savedConcurrentRequest.status === 'accepted'));
  assert.equal(finalAdminStats.body.stats.rejectedRequests, 2 + Number(savedConcurrentRequest.status === 'rejected'));
  const activeSkillsAfterHistoryArchive = await request(app)
    .get('/api/skills/mine')
    .set(authHeaders(ownerToken));
  assert.equal(activeSkillsAfterHistoryArchive.body.skills.length, 0);

  const selfDeactivation = await request(app)
    .patch(`/api/admin/users/${adminUser.id}/status`)
    .set(authHeaders(adminToken))
    .send({ isActive: false });
  assert.equal(selfDeactivation.status, 400);
  const deactivatedLearner = await request(app)
    .patch(`/api/admin/users/${learnerRegistration.body.user.id}/status`)
    .set(authHeaders(adminToken))
    .send({ isActive: false });
  assert.equal(deactivatedLearner.status, 200);
  assert.equal(deactivatedLearner.body.user.isActive, false);
  const revokedLearnerSession = await request(app)
    .get('/api/users/me')
    .set(authHeaders(learnerToken));
  assert.equal(revokedLearnerSession.status, 401);
  const inactiveLogin = await request(app).post('/api/auth/login').send({
    email: 'learner@example.test',
    password: 'learner-password-123',
  });
  assert.equal(inactiveLogin.status, 401);
  const inactiveUsers = await request(app)
    .get('/api/admin/users?status=inactive')
    .set(authHeaders(adminToken));
  assert.equal(inactiveUsers.body.pagination.total, 1);
  const reactivatedLearner = await request(app)
    .patch(`/api/admin/users/${learnerRegistration.body.user.id}/status`)
    .set(authHeaders(adminToken))
    .send({ isActive: true });
  assert.equal(reactivatedLearner.status, 200);
  assert.equal(reactivatedLearner.body.user.isActive, true);
  const stillRevokedLearnerSession = await request(app)
    .get('/api/users/me')
    .set(authHeaders(learnerToken));
  assert.equal(stillRevokedLearnerSession.status, 401);

  const adminLogout = await request(app)
    .post('/api/admin/auth/logout')
    .set(authHeaders(adminToken));
  assert.equal(adminLogout.status, 200);
  const adminClearedCookie = adminLogout.headers['set-cookie'].find((value) => value.startsWith('skillswap_session='));
  assert.match(adminClearedCookie, /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  const revokedAdminSession = await request(app)
    .get('/api/admin/dashboard')
    .set(authHeaders(adminToken));
  assert.equal(revokedAdminSession.status, 401);

  const logout = await request(app).post('/api/auth/logout').set(authHeaders(ownerToken));
  assert.equal(logout.status, 200);
  const clearedCookie = logout.headers['set-cookie'].find((value) => value.startsWith('skillswap_session='));
  assert.match(clearedCookie, /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  const revokedSession = await request(app).get('/api/users/me').set(authHeaders(ownerToken));
  assert.equal(revokedSession.status, 401);
  const revokedSessionRestore = await request(app).get('/api/auth/me').set(authHeaders(ownerToken));
  assert.equal(revokedSessionRestore.status, 200);
  assert.equal(revokedSessionRestore.body.user, null);
  const relogin = await request(app).post('/api/auth/login').send({
    email: 'owner@example.test',
    password: 'owner-password-123',
  });
  assert.equal(relogin.status, 200);
  const reloginSession = sessionCookie(relogin);
  const preferencesAfterLogin = await request(app)
    .get('/api/users/me/notification-preferences')
    .set(authHeaders(reloginSession));
  assert.deepEqual(preferencesAfterLogin.body.preferences, preferenceUpdate.body.preferences);

  const missingRoute = await request(app).get('/api/missing');
  assert.equal(missingRoute.status, 404);
  assert.match(missingRoute.body.message, /Route not found/);

  const malformedId = await request(app).get('/api/skills/not-an-object-id');
  assert.equal(malformedId.status, 400);
  assert.ok(learner);

  const resetUser = await User.create({
    name: 'Password Reset Member',
    email: 'password-reset@example.test',
    password: 'initial-password-123',
  });
  const resetUserId = resetUser.id;
  const resetUserSession = `${SESSION_COOKIE_NAME}=${createAccessToken(resetUser.id, resetUser.tokenVersion)}`;

  if (!emailConfigured) {
    const unavailableEmail = await request(app).post('/api/auth/forgot-password').send({
      email: 'password-reset@example.test',
    });
    assert.equal(unavailableEmail.status, 503);
    assert.match(unavailableEmail.body.message, /SMTP_HOST.*SMTP_PORT.*SMTP_USER.*SMTP_PASSWORD.*SMTP_FROM/);
    const unchangedResetFields = await User.findById(resetUserId)
      .select('+passwordResetTokenHash +passwordResetExpiresAt');
    assert.equal(unchangedResetFields.passwordResetTokenHash, undefined);
    assert.equal(unchangedResetFields.passwordResetExpiresAt, undefined);
  }

  const resetToken = 'a'.repeat(64);
  const resetTokenHash = createHash('sha256').update(resetToken).digest('hex');
  await User.updateOne(
    { _id: resetUserId },
    {
      $set: {
        passwordResetTokenHash: resetTokenHash,
        passwordResetExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    }
  );
  const storedResetToken = await User.findById(resetUserId).select('+passwordResetTokenHash');
  assert.equal(storedResetToken.passwordResetTokenHash, resetTokenHash);
  assert.notEqual(storedResetToken.passwordResetTokenHash, resetToken);
  const resetFieldsNotExposed = await User.findById(resetUserId)
    .select('+passwordResetTokenHash +passwordResetExpiresAt');
  assert.equal('passwordResetTokenHash' in resetFieldsNotExposed.toJSON(), false);
  assert.equal('passwordResetExpiresAt' in resetFieldsNotExposed.toJSON(), false);
  const liveResetSession = await request(app)
    .get('/api/users/me')
    .set(authHeaders(resetUserSession));
  assert.equal(liveResetSession.status, 200);
  const resetPassword = await request(app).post('/api/auth/reset-password').send({
    token: resetToken,
    newPassword: 'new-reset-password-123',
  });
  assert.equal(resetPassword.status, 200);
  assert.match(resetPassword.headers['set-cookie'][0], /Max-Age=0|Expires=Thu, 01 Jan 1970/i);
  const invalidatedResetSession = await request(app)
    .get('/api/users/me')
    .set(authHeaders(resetUserSession));
  assert.equal(invalidatedResetSession.status, 401);
  const resetPasswordHash = await User.findById(resetUserId).select('+password');
  const bcrypt = await import('bcryptjs');
  assert.equal(await bcrypt.compare('new-reset-password-123', resetPasswordHash.password), true);
  assert.equal(await bcrypt.compare('initial-password-123', resetPasswordHash.password), false);

  const reusedResetToken = await request(app).post('/api/auth/reset-password').send({
    token: resetToken,
    newPassword: 'another-reset-password-123',
  });
  assert.equal(reusedResetToken.status, 400);
  const expiredToken = 'b'.repeat(64);
  await User.updateOne(
    { _id: resetUserId },
    {
      $set: {
        passwordResetTokenHash: createHash('sha256').update(expiredToken).digest('hex'),
        passwordResetExpiresAt: new Date(Date.now() - 1000),
      },
    }
  );
  const expiredReset = await request(app).post('/api/auth/reset-password').send({
    token: expiredToken,
    newPassword: 'expired-reset-password-123',
  });
  assert.equal(expiredReset.status, 400);
  const malformedResetToken = await request(app).post('/api/auth/reset-password').send({
    token: 'not-a-reset-token',
    newPassword: 'malformed-reset-password-123',
  });
  assert.equal(malformedResetToken.status, 400);
});
