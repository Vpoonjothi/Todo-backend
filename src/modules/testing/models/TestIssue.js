const { DataTypes } = require('sequelize');
const sequelize = require('../../../config/sequelize');
const TestSession = require('./TestSession');

const TestIssue = sequelize.define('TestIssue', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    sessionId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: TestSession,
            key: 'id'
        }
    },
    module: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    title: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    fileUrl: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    priority: {
        type: DataTypes.ENUM('Low', 'Medium', 'High'),
        defaultValue: 'Medium'
    },
    status: {
        type: DataTypes.ENUM('Open', 'InProgress', 'Fixed', 'Closed', 'Reopened'),
        defaultValue: 'Open'
    },
    createdBy: {
        type: DataTypes.UUID,
        allowNull: true
    },
    assignedTo: {
        type: DataTypes.UUID,
        allowNull: true
    }
}, {
    tableName: 'test_issues',
    timestamps: true,
    updatedAt: false
});

// Associations
TestSession.hasMany(TestIssue, { foreignKey: 'sessionId', as: 'issues' });
TestIssue.belongsTo(TestSession, { foreignKey: 'sessionId', as: 'session' });

module.exports = TestIssue;
