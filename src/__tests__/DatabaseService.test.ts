import { DatabaseService } from '../DatabaseService';

jest.mock('pg', () => {
  const mPool = {
    query: jest.fn(),
    end: jest.fn()
  };
  return { Pool: jest.fn(() => mPool) };
});

describe('DatabaseService', () => {
  test('should create database service instance', () => {
    const dbService = new DatabaseService();
    expect(dbService).toBeDefined();
  });
});
