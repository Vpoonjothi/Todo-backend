const db = require('../config/db');
const Task = require('../models/taskModel');

exports.getStats = async (req, res, next) => {
    try {
        const selectedDistrict = String(req.query.district || 'All').trim();
        const hasDistrictFilter = selectedDistrict !== '' && selectedDistrict.toLowerCase() !== 'all';
        const startDate = req.query.startDate ? String(req.query.startDate).trim() : '';
        const endDate = req.query.endDate ? String(req.query.endDate).trim() : '';

        const whereParts = ['(is_deleted = FALSE OR is_deleted IS NULL)'];
        const whereParams = [];

        if (hasDistrictFilter) {
            whereParts.push('district = ?');
            whereParams.push(selectedDistrict);
        }
        if (startDate) {
            whereParts.push('DATE(created_at) >= ?');
            whereParams.push(startDate);
        }
        if (endDate) {
            whereParts.push('DATE(created_at) <= ?');
            whereParams.push(endDate);
        }

        const whereClause = whereParts.join(' AND ');

        console.log('Received District:', selectedDistrict);

        // 1. Total Schools
        const [totalRows] = await db.execute(`SELECT COUNT(*) as count FROM schools WHERE ${whereClause}`, whereParams);
        const totalSchools = totalRows[0].count;

        // 2. Count by Board
        const [boardRows] = await db.execute(
            `SELECT board, COUNT(*) as count FROM schools WHERE ${whereClause} GROUP BY board`,
            whereParams
        );
        const boardCounts = { CBSE: 0, STATE: 0 };
        boardRows.forEach(row => {
            boardCounts[row.board] = row.count;
        });

        // 3. Count by Status
        const [statusRows] = await db.execute(
            `SELECT status, COUNT(*) as count FROM schools WHERE ${whereClause} GROUP BY status`,
            whereParams
        );
        const statusCounts = { PENDING: 0, CONFIRMED: 0, CLOSED: 0 };
        statusRows.forEach(row => {
            statusCounts[row.status] = row.count;
        });

        // 6. District-wise Counts
        const districtSql = `SELECT district, COUNT(*) as count FROM schools WHERE ${whereClause} GROUP BY district`;
        const [districtRows] = await db.execute(districtSql, whereParams);
        const districtCounts = {};
        districtRows.forEach(row => {
            if (row.district) {
                districtCounts[row.district] = row.count;
            }
        });

        // 6b. District + Board Counts
        const districtBoardSql = `SELECT district, board, COUNT(*) as count FROM schools WHERE ${whereClause} GROUP BY district, board`;
        const [districtBoardRows] = await db.execute(districtBoardSql, whereParams);
        const districtBoardCounts = {};
        districtBoardRows.forEach(row => {
            if (row.district) {
                if (!districtBoardCounts[row.district]) districtBoardCounts[row.district] = { CBSE: 0, STATE: 0 };
                districtBoardCounts[row.district][row.board] = row.count;
            }
        });

        // 7. Completions over time (for Graph)
        // We use updated_at for schools with status 'CONFIRMED' as the completion date
        const completionParts = ["status = 'CONFIRMED'", '(is_deleted = FALSE OR is_deleted IS NULL)'];
        const completionParams = [];
        if (hasDistrictFilter) {
            completionParts.push('district = ?');
            completionParams.push(selectedDistrict);
        }
        if (startDate) {
            completionParts.push('DATE(updated_at) >= ?');
            completionParams.push(startDate);
        }
        if (endDate) {
            completionParts.push('DATE(updated_at) <= ?');
            completionParams.push(endDate);
        }
        const completionSql = `
            SELECT updated_at as date 
            FROM schools 
            WHERE ${completionParts.join(' AND ')}
            ORDER BY updated_at ASC
        `;
        const [completionRows] = await db.execute(completionSql, completionParams);

        // 4. Staff Performance
        const staffJoinFilters = ['(s.is_deleted = FALSE OR s.is_deleted IS NULL)'];
        const staffParams = [];
        if (hasDistrictFilter) {
            staffJoinFilters.push('s.district = ?');
            staffParams.push(selectedDistrict);
        }
        if (startDate) {
            staffJoinFilters.push('DATE(s.created_at) >= ?');
            staffParams.push(startDate);
        }
        if (endDate) {
            staffJoinFilters.push('DATE(s.created_at) <= ?');
            staffParams.push(endDate);
        }

        const sqlStaff = `
        SELECT u.email as username, 
               COUNT(s.id) as assigned_count,
               SUM(CASE WHEN s.status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed_count,
               SUM(CASE WHEN s.status = 'PENDING' THEN 1 ELSE 0 END) as pending_count
        FROM users u
        LEFT JOIN schools s ON u.id = s.assigned_user_id
            AND ${staffJoinFilters.join(' AND ')}
        WHERE u.role = 'USER'
        GROUP BY u.id
    `;
        const [staffRows] = await db.execute(sqlStaff, staffParams);

        // 5. Task Stats
        const taskStats = await Task.getStats(null); // Always show global stats for both roles

        res.status(200).json({
            status: 'success',
            data: {
                global: {
                    total_schools: totalSchools,
                    totalSchools: totalSchools,
                    by_board: boardCounts,
                    cbseSchools: boardCounts.CBSE || 0,
                    stateBoardSchools: boardCounts.STATE || 0,
                    by_status: statusCounts,
                    by_district: districtCounts,
                    by_district_board: districtBoardCounts,
                    districtSchoolCount: hasDistrictFilter ? totalSchools : 0
                },
                completions: completionRows,
                staff_performance: staffRows,
                task_stats: taskStats
            }
        });
    } catch (err) {
        next(err);
    }
};
