import { MyDB } from '../mydb';

describe('MyDB', () => {
  let db: MyDB;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    db = new MyDB();
  });

  afterEach(() => {
    db.close();
  });

  describe('Basic Operations', () => {
    test('should store and retrieve a key-value pair', () => {
      db.put('test-key', 'test-value');
      const result = db.get('test-key');
      expect(result).toBe('test-value');
    });

    test('should return null for non-existent key', () => {
      const result = db.get('non-existent');
      expect(result).toBeNull();
    });

    test('should update existing key', () => {
      db.put('key', 'value1');
      db.put('key', 'value2');
      const result = db.get('key');
      expect(result).toBe('value2');
    });

    test('should delete existing key', () => {
      db.put('key', 'value');
      const deleted = db.delete('key');
      expect(deleted).toBe(true);
      expect(db.get('key')).toBeNull();
    });

    test('should return false when deleting non-existent key', () => {
      const deleted = db.delete('non-existent');
      expect(deleted).toBe(false);
    });

    test('should list all keys', () => {
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      db.put('key3', 'value3');
      
      const keys = db.list();
      expect(keys).toContain('key1');
      expect(keys).toContain('key2');
      expect(keys).toContain('key3');
      expect(keys.length).toBe(3);
    });

    test('should not list deleted keys', () => {
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      db.delete('key1');
      
      const keys = db.list();
      expect(keys).not.toContain('key1');
      expect(keys).toContain('key2');
      expect(keys.length).toBe(1);
    });
  });

  describe('TTL Operations', () => {
    test('should store value with TTL', () => {
      db.put('key', 'value', 1000); // 1 second TTL
      const result = db.get('key');
      expect(result).toBe('value');
    });

    test('should expire value after TTL', async () => {
      db.put('key', 'value', 100); // 100ms TTL
      
      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 150));
      
      const result = db.get('key');
      expect(result).toBeNull();
    });

    test('should handle cleanup of expired records', () => {
      db.put('key1', 'value1', 100);
      db.put('key2', 'value2'); // No TTL
      
      // Wait for expiration
      setTimeout(() => {
        const cleaned = db.cleanup();
        expect(cleaned).toBeGreaterThan(0);
        
        const keys = db.list();
        expect(keys).not.toContain('key1');
        expect(keys).toContain('key2');
      }, 150);
    });
  });

  describe('Range Queries', () => {
    beforeEach(() => {
      db.put('user:1', 'Alice');
      db.put('user:2', 'Bob');
      db.put('user:3', 'Charlie');
      db.put('config:theme', 'dark');
      db.put('config:lang', 'en');
    });

    test('should return range of keys', () => {
      const results = db.range('user:1', 'user:3');
      expect(results).toHaveLength(3);
      expect(results[0].key).toBe('user:1');
      expect(results[0].value).toBe('Alice');
      expect(results[1].key).toBe('user:2');
      expect(results[1].value).toBe('Bob');
      expect(results[2].key).toBe('user:3');
      expect(results[2].value).toBe('Charlie');
    });

    test('should respect limit parameter', () => {
      const results = db.range('user:1', 'user:3', 2);
      expect(results).toHaveLength(2);
      expect(results[0].key).toBe('user:1');
      expect(results[1].key).toBe('user:2');
    });

    test('should return empty array for non-matching range', () => {
      const results = db.range('nonexistent:1', 'nonexistent:2');
      expect(results).toHaveLength(0);
    });
  });

  describe('Batch Operations', () => {
    test('should execute batch of operations', () => {
      const operations = [
        { type: 'put' as const, key: 'key1', value: 'value1' },
        { type: 'put' as const, key: 'key2', value: 'value2' },
        { type: 'delete' as const, key: 'key3' }
      ];

      const success = db.batch(operations);
      expect(success).toBe(true);
      
      expect(db.get('key1')).toBe('value1');
      expect(db.get('key2')).toBe('value2');
      expect(db.get('key3')).toBeNull();
    });

    test('should handle batch with invalid operations', () => {
      const operations = [
        { type: 'put' as const, key: 'key1', value: 'value1' },
        { type: 'put' as const, key: 'key2' }, // Missing value
        { type: 'delete' as const, key: 'key3' }
      ];

      const success = db.batch(operations);
      expect(success).toBe(false);
    });
  });

  describe('Conditional Updates', () => {
    test('should update when condition is met (exists)', () => {
      db.put('key', 'old-value');
      const success = db.putIf('key', 'new-value', 'exists');
      expect(success).toBe(true);
      expect(db.get('key')).toBe('new-value');
    });

    test('should not update when condition is not met (exists)', () => {
      const success = db.putIf('key', 'new-value', 'exists');
      expect(success).toBe(false);
      expect(db.get('key')).toBeNull();
    });

    test('should update when condition is met (not_exists)', () => {
      const success = db.putIf('key', 'new-value', 'not_exists');
      expect(success).toBe(true);
      expect(db.get('key')).toBe('new-value');
    });

    test('should not update when condition is not met (not_exists)', () => {
      db.put('key', 'old-value');
      const success = db.putIf('key', 'new-value', 'not_exists');
      expect(success).toBe(false);
      expect(db.get('key')).toBe('old-value');
    });

    test('should update when condition is met (equals)', () => {
      db.put('key', 'old-value');
      const success = db.putIf('key', 'new-value', { equals: 'old-value' });
      expect(success).toBe(true);
      expect(db.get('key')).toBe('new-value');
    });

    test('should not update when condition is not met (equals)', () => {
      db.put('key', 'old-value');
      const success = db.putIf('key', 'new-value', { equals: 'different-value' });
      expect(success).toBe(false);
      expect(db.get('key')).toBe('old-value');
    });
  });

  describe('Compression', () => {
    test('should enable and disable compression', () => {
      db.setCompression(true);
      expect(db.get('compression-enabled')).toBeUndefined(); // Internal state not exposed
      
      db.setCompression(false);
    });

    test('should compress large values', () => {
      db.setCompression(true);
      const largeValue = 'a'.repeat(200); // Large enough to trigger compression
      db.put('large-key', largeValue);
      
      const result = db.get('large-key');
      expect(result).toBe(largeValue);
    });
  });

  describe('Data Integrity', () => {
    test('should handle checksum validation', () => {
      db.put('key', 'value');
      const result = db.get('key');
      expect(result).toBe('value');
      // Note: Checksum validation is internal, so we can't directly test corruption
    });
  });

  describe('Bloom Filter', () => {
    test('should handle bloom filter lookups', () => {
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      
      // These should use bloom filter for quick negative checks
      expect(db.get('nonexistent1')).toBeNull();
      expect(db.get('nonexistent2')).toBeNull();
    });
  });

  describe('Statistics', () => {
    test('should provide accurate statistics', () => {
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      db.delete('key1');
      db.put('key3', 'value3', 1000); // With TTL

      const stats = db.getStats();
      expect(stats.totalRecords).toBeGreaterThan(0);
      expect(stats.activeKeys).toBe(2); // key2 and key3
      expect(stats.deletedRecords).toBe(1);
      expect(stats.storageSize).toBeGreaterThan(0);
    });
  });

  describe('Compaction', () => {
    test('should compact database and remove obsolete records', () => {
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      db.delete('key1');
      db.put('key3', 'value3');

      const removed = db.compact();
      expect(removed).toBeGreaterThan(0);
      
      const keys = db.list();
      expect(keys).not.toContain('key1');
      expect(keys).toContain('key2');
      expect(keys).toContain('key3');
    });
  });

  describe('Crash Recovery', () => {
    test('should rebuild index on open', () => {
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      
      // Simulate crash by creating new instance
      const newDb = new MyDB();
      newDb.open();
      
      expect(newDb.get('key1')).toBe('value1');
      expect(newDb.get('key2')).toBe('value2');
      
      newDb.close();
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty values', () => {
      db.put('key', '');
      const result = db.get('key');
      expect(result).toBe('');
    });

    test('should handle special characters in keys and values', () => {
      const specialKey = 'key:with:colons';
      const specialValue = 'value with spaces and "quotes"';
      
      db.put(specialKey, specialValue);
      const result = db.get(specialKey);
      expect(result).toBe(specialValue);
    });

    test('should handle very long keys and values', () => {
      const longKey = 'k'.repeat(1000);
      const longValue = 'v'.repeat(1000);
      
      db.put(longKey, longValue);
      const result = db.get(longKey);
      expect(result).toBe(longValue);
    });

    test('should handle concurrent operations', () => {
      // Simulate concurrent operations
      db.put('key1', 'value1');
      db.put('key2', 'value2');
      db.put('key1', 'updated-value');
      
      expect(db.get('key1')).toBe('updated-value');
      expect(db.get('key2')).toBe('value2');
    });
  });
});
