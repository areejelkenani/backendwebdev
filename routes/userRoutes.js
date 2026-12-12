// routes/userRoutes.js
// URLs under /users. Every route here is admin-only:
// verifyToken (401 if not logged in) -> verifyAdmin (403 if not admin) -> controller

const express = require('express');
const {
    getUsers,
    getUserById,
    createUser,
    updateUser,
    updateApproval,
    deleteUser
} = require('../controllers/userController');
const { verifyToken } = require('../middlewares/verifyToken');
const { verifyAdmin } = require('../middlewares/verifyRole');

const router = express.Router();

// Applies the two checks to every route below
router.use(verifyToken, verifyAdmin);

router.get('/', getUsers);
router.post('/', createUser);
router.get('/:id', getUserById);
router.put('/:id', updateUser);
router.patch('/:id/approval', updateApproval);
router.delete('/:id', deleteUser);

module.exports = router;
