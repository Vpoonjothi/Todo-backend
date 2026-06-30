const { DataTypes } = require('sequelize');
const sequelize = require('../../../config/sequelize');

const TestSession = sequelize.define('TestSession', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    title: {
        type: DataTypes.STRING,
        allowNull: false
    },
    createdBy: {
        type: DataTypes.UUID,
        allowNull: true
    }
}, {
    tableName: 'test_sessions',
    timestamps: true,
    updatedAt: false
});

module.exports = TestSession;
