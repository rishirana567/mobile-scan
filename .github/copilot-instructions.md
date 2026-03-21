# QR Pay - QR Code Payment System

## Project Overview
A mobile payment application that allows users to scan QR codes to transfer money between bank accounts.

## Tech Stack
- **Mobile App**: React Native with Expo, TypeScript
- **Backend API**: Node.js, Express, TypeScript
- **Database**: SQLite (dev) / PostgreSQL (prod)
- **Authentication**: JWT tokens
- **QR Scanning**: expo-camera / expo-barcode-scanner

## Project Structure
- `/mobile` - React Native Expo mobile app
- `/backend` - Express REST API server
- Root contains shared configuration

## Conventions
- Use TypeScript strict mode throughout
- Use async/await for all asynchronous operations
- Use environment variables for secrets (never hardcode)
- API responses follow `{ success: boolean, data?: any, error?: string }` format
- All monetary amounts stored as integers (cents) to avoid floating point issues
- Input validation on both client and server side
- Use parameterized queries for all database operations
