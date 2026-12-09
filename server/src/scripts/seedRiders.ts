import mongoose from 'mongoose';
import { DeliveryRider } from '../models/DeliveryRider.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const riders = [
  {
    name: 'Rahul Kumar',
    phone: '9876543210',
    vehicle: 'Bike',
    vehicleNumber: 'RJ14-AB-1234',
    rating: 4.8,
    photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul',
    isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [75.7873, 26.9124] }, // Jaipur center
  },
  {
    name: 'Amit Singh',
    phone: '9988776655',
    vehicle: 'Scooter',
    vehicleNumber: 'RJ14-CD-5678',
    rating: 4.6,
    photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Amit',
    isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [75.8200, 26.9300] }, // East Jaipur
  },
  {
    name: 'Vijay Sharma',
    phone: '9112233445',
    vehicle: 'Bike',
    vehicleNumber: 'RJ14-EF-9012',
    rating: 4.9,
    photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vijay',
    isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [75.7500, 26.8900] }, // South Jaipur
  },
  {
    name: 'Deepak Verma',
    phone: '9765432109',
    vehicle: 'Scooter',
    vehicleNumber: 'RJ14-GH-3456',
    rating: 4.7,
    photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Deepak',
    isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [75.8100, 26.9500] }, // North Jaipur
  },
  {
    name: 'Suresh Patel',
    phone: '9654321098',
    vehicle: 'Cycle',
    vehicleNumber: 'N/A',
    rating: 4.5,
    photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Suresh',
    isAvailable: true,
    currentLocation: { type: 'Point', coordinates: [75.7700, 26.9200] }, // West Jaipur
  },
];

async function seedRiders() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/greencart';
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB');

    // Clear existing riders
    const deleteCount = await DeliveryRider.deleteMany({});
    console.log(`🗑️  Deleted ${deleteCount.deletedCount} existing riders`);

    // Insert new riders
    const insertedRiders = await DeliveryRider.insertMany(riders);
    console.log(`✅ Successfully seeded ${insertedRiders.length} delivery riders!`);

    insertedRiders.forEach((rider) => {
      console.log(`   - ${rider.name} (${rider.vehicle}) - ${rider.vehicleNumber}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding riders:', error);
    process.exit(1);
  }
}

seedRiders();
