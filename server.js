const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5007;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// MongoDB Mongoose Schema
const workoutSchema = new mongoose.Schema({
  category: {
    type: String,
    required: true,
    enum: ['Weightlifting', 'Cardio', 'Yoga', 'Steps']
  },
  duration: { type: Number, required: true }, // in minutes
  calories: { type: Number, required: true },
  steps: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  date: { type: Date, default: Date.now }
});

const Workout = mongoose.model('Workout', workoutSchema);

// MongoDB Connection & Auto-Seeding
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fittrack_pro_db';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB (fittrack_pro_db) successfully');
    await autoSeedData();
  })
  .catch(err => {
    console.error('⚠️  MongoDB Connection Error:', err.message);
    console.log('💡 Ensure MongoDB is running locally on port 27017.');
  });

// Auto-seed 7 days of realistic workout data if DB is empty
async function autoSeedData() {
  try {
    const count = await Workout.countDocuments();
    if (count === 0) {
      console.log('🌱 DB is empty. Auto-seeding 7 days of workout data...');

      const now = new Date();
      const createPastDate = (daysAgo, hours = 8) => {
        const d = new Date(now);
        d.setDate(d.getDate() - daysAgo);
        d.setHours(hours, 0, 0, 0);
        return d;
      };

      const seedWorkouts = [
        {
          category: 'Cardio',
          duration: 45,
          calories: 520,
          steps: 6800,
          notes: 'Morning HIIT session - 10 rounds of tabata intervals. Pre-workout: Beetroot, carrots & mosambi juice',
          date: createPastDate(6, 7)
        },
        {
          category: 'Weightlifting',
          duration: 75,
          calories: 760,
          steps: 3200,
          notes: 'Heavy leg day - Squats 5x5, Romanian Deadlifts, Leg Press. Felt strong today!',
          date: createPastDate(5, 17)
        },
        {
          category: 'Yoga',
          duration: 40,
          calories: 220,
          steps: 1100,
          notes: 'Full body mobility flow & deep stretch. Active recovery after heavy lifting. Very relaxing.',
          date: createPastDate(4, 8)
        },
        {
          category: 'Steps',
          duration: 80,
          calories: 780,
          steps: 10500,
          notes: 'Long trail walk + stairs challenge. Hit 10.5k steps. Beautiful morning outside.',
          date: createPastDate(3, 6)
        },
        {
          category: 'Weightlifting',
          duration: 80,
          calories: 840,
          steps: 2900,
          notes: 'Upper body strength - Bench Press, Overhead Press, Weighted Dips. Hypertrophy focus.',
          date: createPastDate(2, 16)
        },
        {
          category: 'Cardio',
          duration: 50,
          calories: 610,
          steps: 7200,
          notes: 'Rowing machine 20 mins + Assault bike intervals. Lungs on fire in the best way.',
          date: createPastDate(1, 9)
        },
        {
          category: 'Weightlifting',
          duration: 70,
          calories: 700,
          steps: 3400,
          notes: 'Pull day - Weighted Pull-Ups, Barbell Rows, Cable Pullovers. Back and biceps smashed.',
          date: createPastDate(0, 15)
        }
      ];

      await Workout.insertMany(seedWorkouts);
      console.log('✅ Auto-seeded 7 days of workout data successfully!');
    }
  } catch (error) {
    console.error('❌ Error during auto-seeding:', error.message);
  }
}

// REST API ENDPOINTS

// GET /api/workouts - Fetch all workouts sorted newest first
app.get('/api/workouts', async (req, res) => {
  try {
    const workouts = await Workout.find().sort({ date: -1 });
    res.json(workouts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve workout logs' });
  }
});

// POST /api/workouts - Add a new workout entry
app.post('/api/workouts', async (req, res) => {
  try {
    const { category, duration, calories, steps, notes, date } = req.body;

    if (!category || !duration || !calories) {
      return res.status(400).json({ error: 'Category, duration, and calories are required.' });
    }

    const newWorkout = new Workout({
      category,
      duration: Number(duration),
      calories: Number(calories),
      steps: steps ? Number(steps) : 0,
      notes: notes || '',
      date: date ? new Date(date) : new Date()
    });

    const saved = await newWorkout.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: 'Failed to log workout: ' + error.message });
  }
});

// DELETE /api/workouts/:id - Remove a workout by ID
app.delete('/api/workouts/:id', async (req, res) => {
  try {
    const deleted = await Workout.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Workout not found' });
    }
    res.json({ message: 'Workout deleted successfully', id: req.params.id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete workout' });
  }
});

// Serve Frontend SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Boot Server on Port 5007
app.listen(PORT, () => {
  console.log(`🚀 FitTrack Pro (Kinetic Widget OS) running on http://localhost:${PORT}`);
});
