const { zod } = require('../middleware/validate'); // Assuming validate middleware uses zod
const { z } = require('zod');

const createSessionSchema = z.object({
    title: z.string().min(1, 'Title is required'),
});

const createIssueSchema = z.object({
    sessionId: z.string().uuid().optional(),
    module: z.string().min(1, 'Module is required'),
    title: z.string().min(1, 'Title is required'),
    description: z.string().optional(),
    priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
    status: z.enum(['Open', 'InProgress', 'Fixed', 'Closed', 'Reopened']).default('Open'),
});

const updateIssueStatusSchema = z.object({
    status: z.enum(['Open', 'InProgress', 'Fixed', 'Closed', 'Reopened']),
});

module.exports = {
    createSessionSchema,
    createIssueSchema,
    updateIssueStatusSchema,
};
