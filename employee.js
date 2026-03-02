const express = require('express');
const { body, validationResult } = require('express-validator');

const Employee = require('../models/Employee');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules for create/update
const employeeValidators = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('position').notEmpty().withMessage('Position is required'),
  body('department').notEmpty().withMessage('Department is required'),
  body('salary')
    .isFloat({ min: 0 })
    .withMessage('Salary must be a positive number'),
  body('dateOfJoining')
    .isISO8601()
    .toDate()
    .withMessage('Valid date of joining is required'),
];

// CREATE employee
router.post('/', auth, employeeValidators, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const data = { ...req.body, createdBy: req.admin.id };
    const employee = await Employee.create(data);
    return res.status(201).json(employee);
  } catch (err) {
    console.error('Create employee error:', err.message);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Employee with this email already exists' });
    }
    return res.status(500).json({ message: 'Server error' });
  }
});

// READ all employees
router.get('/', auth, async (req, res) => {
  try {
    const employees = await Employee.find().sort({ createdAt: -1 });
    return res.json(employees);
  } catch (err) {
    console.error('Get employees error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

// READ single employee
router.get('/:id', auth, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    return res.json(employee);
  } catch (err) {
    console.error('Get employee error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

// UPDATE employee
router.put('/:id', auth, employeeValidators, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const updateData = { ...req.body };
    const employee = await Employee.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    return res.json(employee);
  } catch (err) {
    console.error('Update employee error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

// DELETE employee
router.delete('/:id', auth, async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    return res.json({ message: 'Employee deleted successfully' });
  } catch (err) {
    console.error('Delete employee error:', err.message);
    return res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

