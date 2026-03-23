import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();
await mongoose.connect(process.env.MONGODB_URI);
const User = mongoose.model('User', new mongoose.Schema({ email:String, role:String, name:String }, { strict:false }));
const users = await User.find({ role: 'instructor' }).select('email name role');
console.log('Instructors in DB:');
users.forEach(u => console.log(` - ${u.email} (${u.name})`));
await mongoose.disconnect();
