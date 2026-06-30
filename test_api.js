const axios = require('axios');
const FormData = require('form-data');
const jwt = require('jsonwebtoken');
const fs = require('fs');

async function run() {
    try {
        const token = jwt.sign({id: 8, role: 'TESTER'}, 'super-secret-key-change-this-in-production', {expiresIn: '7d'});
        const form = new FormData();
        form.append('title', 'Test Bug API');
        form.append('description', 'This is a description');
        form.append('priority', 'MEDIUM');
        form.append('severity', 'MINOR');
        
        const res = await axios.post('http://localhost:3008/api/projects/20/bugs', form, {
            headers: {
                ...form.getHeaders(),
                Authorization: `Bearer ${token}`
            }
        });
        console.log('Success:', res.data);
    } catch (err) {
        console.error('Error:', err.response ? err.response.data : err.message);
    }
}
run();
