import mongoose from 'mongoose';
const { Schema, model } = mongoose;

// Collection 1: users
export const User = model('User', new Schema({
  username: { type: String, required: true, trim: true, maxlength: 30 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true } // bcrypt hash
}, { timestamps: true }));

// Collection 2: posts (likes and comments are embedded)
export const Post = model('Post', new Schema({
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  username: { type: String, required: true },
  text: { type: String, default: '', maxlength: 1000 },
  image: { type: String, default: '' }, // compressed data URL
  edited: Boolean,
  likes: [String], // usernames of people who liked
  comments: [{ username: String, text: { type: String, maxlength: 300 }, edited: Boolean, createdAt: { type: Date, default: Date.now } }]
}, { timestamps: true }));
