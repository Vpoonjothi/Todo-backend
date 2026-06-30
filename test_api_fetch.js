const jwt = require('jsonwebtoken');

async function run() {
    try {
        const token = jwt.sign({id: 8, role: 'TESTER'}, 'super-secret-key-change-this-in-production', {expiresIn: '7d'});
        
        const formBody = new FormData();
        formBody.append('title', 'Test Bug API');
        formBody.append('description', 'This is a description');
        formBody.append('priority', 'MEDIUM');
        formBody.append('severity', 'MINOR');
        
        const res = await fetch('http://localhost:3008/api/projects/20/bugs', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: formBody
        });
        const data = await res.json();
        console.log('Status:', res.status);
        console.log('Response:', data);
    } catch (err) {
        console.error('Error:', err.message);
    }
}
run();
