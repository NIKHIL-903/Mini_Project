import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const ensureSparseUserIdIndex = async () => {
    const usersCollection = mongoose.connection.collection('users');
    const indexes = await usersCollection.indexes();
    const userIdIndex = indexes.find((index) => index.name === 'userId_1');

    if (userIdIndex?.unique && userIdIndex?.sparse) {
        return;
    }

    if (userIdIndex) {
        console.warn('Repairing legacy users.userId_1 index to be unique+sparse');
        await usersCollection.updateMany(
            { userId: null },
            { $unset: { userId: '' } }
        );
        await usersCollection.dropIndex('userId_1');
    }

    await usersCollection.createIndex(
        { userId: 1 },
        { name: 'userId_1', unique: true, sparse: true }
    );
};

/**
 * Connects to MongoDB using the URI from environment variables
 */
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        await ensureSparseUserIdIndex();
    } catch (error) {
        console.error(`Error connecting to MongoDB: ${error.message}`);
        process.exit(1); // Exit process with failure
    }
};

export default connectDB;
