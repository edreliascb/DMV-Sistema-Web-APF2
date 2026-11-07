const express = require('express');

const router = express.Router();

const {
    login
} = require('../controllers/auth.controller');


/* =========================================================
   LOGIN
   POST /api/auth/login
   ========================================================= */

router.post(
    '/login',
    login
);


module.exports = router;