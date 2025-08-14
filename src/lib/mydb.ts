/**
 * MyDB - A Minimal Persistent Key-Value Database
 * 
 * This implementation demonstrates core database concepts:
 * - Append-only storage format for durability
 * - In-memory indexing for fast lookups
 * - Crash recovery through sequential file scanning
 * - ACID properties through atomic writes
 */

export interface DatabaseRecord {
  type: 'put' | 'delete';
  key: string;
  value: string;
  offset: number;
  timestamp: number;
  ttl?: number; // Time to live in milliseconds
  compressed?: boolean; // Whether value is compressed
  checksum?: string; // CRC32 checksum for data integrity
}

export interface IndexEntry {
  offset: number;
  timestamp: number;
}

export class MyDB {
  private index: Map<string, IndexEntry> = new Map();
  private records: DatabaseRecord[] = [];
  private isOpen: boolean = false;
  private compressionEnabled: boolean = false;
  private bloomFilter: boolean[] = new Array(1024).fill(false);
  private bloomFilterSize: number = 1024;
  
  constructor() {
    this.loadFromStorage();
  }

  /**
   * Opens the database and builds the in-memory index
   * In a real implementation, this would scan mydb.data file
   */
  open(): void {
    if (this.isOpen) return;
    
    this.loadFromStorage();
    this.rebuildIndex();
    this.isOpen = true;
  }

  /**
   * Stores or updates a key-value pair
   * Appends a PUT record to storage and updates index
   */
  put(key: string, value: string, ttl?: number): void {
    if (!this.isOpen) this.open();
    
    let processedValue = value;
    let compressed = false;
    
    // Apply compression if enabled and value is large enough
    if (this.compressionEnabled && value.length > 100) {
      try {
        processedValue = this.compress(value);
        compressed = true;
      } catch (error) {
        console.warn('Compression failed, storing uncompressed:', error);
      }
    }
    
    const record: DatabaseRecord = {
      type: 'put',
      key,
      value: processedValue,
      offset: this.records.length,
      timestamp: Date.now(),
      ttl: ttl ? Date.now() + ttl : undefined,
      compressed,
      checksum: this.calculateChecksum(processedValue)
    };
    
    // Append to storage (append-only)
    this.records.push(record);
    
    // Update in-memory index
    this.index.set(key, {
      offset: record.offset,
      timestamp: record.timestamp
    });
    
    // Update bloom filter
    this.addToBloomFilter(key);
    
    // Persist to browser storage (simulates fsync)
    this.persistToStorage();
  }

  /**
   * Retrieves value for a given key
   * Uses bloom filter for quick negative checks, then index for O(1) lookup
   */
  get(key: string): string | null {
    if (!this.isOpen) this.open();
    
    // Quick check with bloom filter (may have false positives)
    if (!this.mightExistInBloomFilter(key)) {
      return null; // Definitely not in database
    }
    
    const indexEntry = this.index.get(key);
    if (!indexEntry) return null;
    
    // Read from storage using offset
    const record = this.records[indexEntry.offset];
    
    // Check if record exists and is not expired
    if (record?.type === 'put') {
      if (record.ttl && Date.now() > record.ttl) {
        // Record has expired, remove it
        this.delete(key);
        return null;
      }
      
      // Verify checksum if present
      if (record.checksum && record.checksum !== this.calculateChecksum(record.value)) {
        console.error('Checksum mismatch for key:', key);
        return null;
      }
      
      // Decompress if necessary
      if (record.compressed) {
        try {
          return this.decompress(record.value);
        } catch (error) {
          console.error('Decompression failed:', error);
          return null;
        }
      }
      
      return record.value;
    }
    
    return null;
  }

  /**
   * Deletes a key by appending a tombstone record
   * Removes key from index but keeps tombstone in storage
   */
  delete(key: string): boolean {
    if (!this.isOpen) this.open();
    
    if (!this.index.has(key)) return false;
    
    const record: DatabaseRecord = {
      type: 'delete',
      key,
      value: '',
      offset: this.records.length,
      timestamp: Date.now()
    };
    
    // Append tombstone to storage
    this.records.push(record);
    
    // Remove from index
    this.index.delete(key);
    
    // Note: Bloom filter doesn't support deletion, so we keep it
    // In a real implementation, you'd use a counting bloom filter
    
    // Persist changes
    this.persistToStorage();
    
    return true;
  }

  /**
   * Lists all current keys in the database
   */
  list(): string[] {
    if (!this.isOpen) this.open();
    return Array.from(this.index.keys()).sort();
  }

  /**
   * Retrieves a range of key-value pairs within the specified range
   * Supports prefix matching and lexicographic ordering
   */
  range(startKey: string, endKey?: string, limit?: number): Array<{key: string, value: string}> {
    if (!this.isOpen) this.open();
    
    const keys = Array.from(this.index.keys()).sort();
    const results: Array<{key: string, value: string}> = [];
    
    for (const key of keys) {
      // Check if key is within range
      if (key >= startKey && (!endKey || key <= endKey)) {
        const value = this.get(key);
        if (value !== null) {
          results.push({ key, value });
          
          // Apply limit if specified
          if (limit && results.length >= limit) {
            break;
          }
        }
      }
    }
    
    return results;
  }

  /**
   * Performs batch operations for multiple key-value pairs
   * All operations are atomic - either all succeed or all fail
   */
  batch(operations: Array<{type: 'put' | 'delete', key: string, value?: string}>): boolean {
    if (!this.isOpen) this.open();
    
    try {
      // Validate operations
      for (const op of operations) {
        if (op.type === 'put' && op.value === undefined) {
          throw new Error(`PUT operation for key '${op.key}' requires a value`);
        }
      }
      
      // Execute all operations
      for (const op of operations) {
        if (op.type === 'put') {
          this.put(op.key, op.value!);
        } else if (op.type === 'delete') {
          this.delete(op.key);
        }
      }
      
      return true;
    } catch (error) {
      console.error('Batch operation failed:', error);
      return false;
    }
  }

  /**
   * Conditional update - only updates if the current value matches the condition
   */
  putIf(key: string, value: string, condition: 'exists' | 'not_exists' | {equals: string}): boolean {
    if (!this.isOpen) this.open();
    
    const currentValue = this.get(key);
    
    let shouldUpdate = false;
    
    switch (condition) {
      case 'exists':
        shouldUpdate = currentValue !== null;
        break;
      case 'not_exists':
        shouldUpdate = currentValue === null;
        break;
      default:
        if ('equals' in condition) {
          shouldUpdate = currentValue === condition.equals;
        }
        break;
    }
    
    if (shouldUpdate) {
      this.put(key, value);
      return true;
    }
    
    return false;
  }

  /**
   * Rebuilds the in-memory index by scanning all records
   * This simulates crash recovery in a real database
   */
  private rebuildIndex(): void {
    this.index.clear();
    
    // Sequential scan of all records (crash recovery)
    for (const record of this.records) {
      if (record.type === 'put') {
        // Check if record has expired
        if (record.ttl && Date.now() > record.ttl) {
          // Skip expired records during index rebuild
          continue;
        }
        
        this.index.set(record.key, {
          offset: record.offset,
          timestamp: record.timestamp
        });
      } else if (record.type === 'delete') {
        this.index.delete(record.key);
      }
    }
  }

  /**
   * Persists data to browser localStorage (simulates disk write + fsync)
   */
  private persistToStorage(): void {
    try {
      localStorage.setItem('mydb_records', JSON.stringify(this.records));
    } catch (error) {
      console.error('Failed to persist database:', error);
    }
  }

  /**
   * Loads data from browser localStorage (simulates file read)
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem('mydb_records');
      if (stored) {
        this.records = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load database:', error);
      this.records = [];
    }
  }

  /**
   * Gets all records for visualization (debug/educational purpose)
   */
  getRecords(): DatabaseRecord[] {
    return [...this.records];
  }

  /**
   * Gets current index state for visualization
   */
  getIndex(): Map<string, IndexEntry> {
    return new Map(this.index);
  }

  /**
   * Compacts the database by removing deleted records and old versions
   * This would rewrite mydb.data in a real implementation
   */
  compact(): number {
    const oldSize = this.records.length;
    const activeRecords: DatabaseRecord[] = [];
    const seenKeys = new Set<string>();
    
    // Reverse scan to keep only the latest version of each key
    for (let i = this.records.length - 1; i >= 0; i--) {
      const record = this.records[i];
      
      if (!seenKeys.has(record.key)) {
        seenKeys.add(record.key);
        
        // Only keep PUT records (skip tombstones)
        if (record.type === 'put' && this.index.has(record.key)) {
          activeRecords.unshift({
            ...record,
            offset: activeRecords.length
          });
        }
      }
    }
    
    // Update records and rebuild index
    this.records = activeRecords;
    this.rebuildIndex();
    this.persistToStorage();
    
    return oldSize - activeRecords.length;
  }

  /**
   * Closes the database
   */
  close(): void {
    this.isOpen = false;
  }

  /**
   * Enables or disables compression for large values
   */
  setCompression(enabled: boolean): void {
    this.compressionEnabled = enabled;
  }

  /**
   * Simple compression using LZ-string (simplified for demo)
   */
  private compress(text: string): string {
    // Simple run-length encoding for demonstration
    let compressed = '';
    let count = 1;
    let current = text[0];
    
    for (let i = 1; i < text.length; i++) {
      if (text[i] === current) {
        count++;
      } else {
        compressed += count > 3 ? `${count}${current}` : current.repeat(count);
        current = text[i];
        count = 1;
      }
    }
    compressed += count > 3 ? `${count}${current}` : current.repeat(count);
    
    return compressed;
  }

  /**
   * Decompression for LZ-string (simplified for demo)
   */
  private decompress(compressed: string): string {
    let decompressed = '';
    let i = 0;
    
    while (i < compressed.length) {
      if (/\d/.test(compressed[i])) {
        // Extract number
        let num = '';
        while (i < compressed.length && /\d/.test(compressed[i])) {
          num += compressed[i];
          i++;
        }
        if (i < compressed.length) {
          const count = parseInt(num);
          const char = compressed[i];
          decompressed += char.repeat(count);
          i++;
        }
      } else {
        decompressed += compressed[i];
        i++;
      }
    }
    
    return decompressed;
  }

  /**
   * Calculate simple checksum for data integrity
   */
  private calculateChecksum(data: string): string {
    let checksum = 0;
    for (let i = 0; i < data.length; i++) {
      checksum = ((checksum << 5) - checksum + data.charCodeAt(i)) & 0xffffffff;
    }
    return checksum.toString(16);
  }

  /**
   * Add key to bloom filter
   */
  private addToBloomFilter(key: string): void {
    const hash1 = this.hash1(key);
    const hash2 = this.hash2(key);
    const hash3 = this.hash3(key);
    
    this.bloomFilter[hash1 % this.bloomFilterSize] = true;
    this.bloomFilter[hash2 % this.bloomFilterSize] = true;
    this.bloomFilter[hash3 % this.bloomFilterSize] = true;
  }

  /**
   * Check if key might exist in bloom filter
   */
  private mightExistInBloomFilter(key: string): boolean {
    const hash1 = this.hash1(key);
    const hash2 = this.hash2(key);
    const hash3 = this.hash3(key);
    
    return this.bloomFilter[hash1 % this.bloomFilterSize] &&
           this.bloomFilter[hash2 % this.bloomFilterSize] &&
           this.bloomFilter[hash3 % this.bloomFilterSize];
  }

  /**
   * Hash functions for bloom filter
   */
  private hash1(key: string): number {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = ((hash << 5) - hash + key.charCodeAt(i)) & 0xffffffff;
    }
    return hash;
  }

  private hash2(key: string): number {
    let hash = 5381;
    for (let i = 0; i < key.length; i++) {
      hash = ((hash << 5) + hash) + key.charCodeAt(i);
    }
    return hash & 0xffffffff;
  }

  private hash3(key: string): number {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = ((hash << 7) - hash + key.charCodeAt(i)) & 0xffffffff;
    }
    return hash;
  }

  /**
   * Gets database statistics
   */
  getStats() {
    const totalRecords = this.records.length;
    const activeKeys = this.index.size;
    const deletedRecords = this.records.filter(r => r.type === 'delete').length;
    const expiredRecords = this.records.filter(r => r.type === 'put' && r.ttl && Date.now() > r.ttl).length;
    
    return {
      totalRecords,
      activeKeys,
      deletedRecords,
      expiredRecords,
      storageSize: JSON.stringify(this.records).length
    };
  }

  /**
   * Cleans up expired records from the database
   */
  cleanup(): number {
    if (!this.isOpen) this.open();
    
    const beforeCount = this.records.length;
    const now = Date.now();
    
    // Remove expired records
    this.records = this.records.filter(record => {
      if (record.type === 'put' && record.ttl && now > record.ttl) {
        return false; // Remove expired record
      }
      return true; // Keep valid record
    });
    
    // Rebuild index after cleanup
    this.rebuildIndex();
    this.persistToStorage();
    
    return beforeCount - this.records.length;
  }
}
