const express = require('express');
const path = require('path');
const openapi = require('../docs/openapi');

const router = express.Router();

router.get('/openapi.json', (req, res) => {
    return res.status(200).json(openapi);
});

router.get('/', (req, res) => {
    return res.sendFile(
        path.join(__dirname, '..', '..', 'frontend', 'api-docs.html')
    );
});

module.exports = router;
