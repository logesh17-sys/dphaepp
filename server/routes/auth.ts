/**
 * server/routes/auth.ts
 * Auth endpoints: register, login, get user by id
 */

import { Router } from 'express';
import { registerUser, loginUser, getUserById, changePassword, updateUserContact } from '../db.js';


const router = Router();

// POST /api/auth/register
router.post('/register', (req, res) => {
  try {
    const user = registerUser(req.body);
    res.status(201).json({ ok: true, user });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    const user = loginUser(email, password);
    res.json({ ok: true, user });
  } catch (err: any) {
    res.status(401).json({ ok: false, error: err.message });
  }
});

// GET /api/auth/user/:id
router.get('/user/:id', (req, res) => {
  const user = getUserById(req.params.id);
  if (!user) return res.status(404).json({ ok: false, error: 'User not found.' });
  res.json({ ok: true, user });
});

// POST /api/auth/change-password
router.post('/change-password', (req, res) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;
    changePassword(userId, currentPassword, newPassword);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// POST /api/auth/update-contact
router.post('/update-contact', (req, res) => {
  try {
    const { userId, email, phone } = req.body;
    if (!userId || !email || !phone) {
      return res.status(400).json({ ok: false, error: 'User ID, Email, and Phone are required.' });
    }
    const user = updateUserContact(userId, email, phone);
    res.json({ ok: true, user });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

export default router;

