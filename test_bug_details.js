const jwt = require('jsonwebtoken');

async function run() {
    try {
        const token = jwt.sign({id: 8, role: 'TESTER'}, 'super-secret-key-change-this-in-production', {expiresIn: '7d'});
        
        const res = await fetch('http://localhost:3008/api/projects/20/bugs/4', {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            }
        });
        const data = await res.json();
        console.log('Status:', res.status);
        console.log('Response:', data);
    } catch (err) {
        console.error('Error:', err.message);
    }
}
run();
