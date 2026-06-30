const TestSession = require('./models/TestSession');
const TestIssue = require('./models/TestIssue');

class TestingService {
    async createSession(data) {
        return await TestSession.create(data);
    }

    async getSessions() {
        return await TestSession.findAll({
            order: [['createdAt', 'DESC']]
        });
    }

    async createIssue(data) {
        return await TestIssue.create(data);
    }

    async getIssuesBySession(sessionId) {
        return await TestIssue.findAll({
            where: { sessionId },
            order: [['createdAt', 'DESC']]
        });
    }

    async updateIssueStatus(id, status) {
        return await TestIssue.update({ status }, {
            where: { id }
        });
    }
}

module.exports = new TestingService();
