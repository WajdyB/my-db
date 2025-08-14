# MyDB - Educational Key-Value Database

An interactive educational implementation of a minimal key-value database that demonstrates core database concepts through a modern web interface.

## 🎯 Project Overview

MyDB is designed to teach fundamental database concepts through hands-on interaction. It implements a simplified but realistic key-value database with the following educational features:

- **Append-only storage format** for durability and crash recovery
- **In-memory indexing** for fast O(1) key lookups
- **ACID properties** through atomic writes and fsync simulation
- **Tombstone deletion** for handling deleted records
- **Interactive terminal** for direct database operations
- **Real-time visualization** of database internals
- **Crash recovery simulation** by rebuilding indexes

## 🚀 Features

### Core Database Operations
- **PUT**: Store or update key-value pairs with optional TTL
- **GET**: Retrieve values by key with O(1) lookup using bloom filters
- **DELETE**: Remove keys using tombstone markers
- **LIST**: View all active keys in the database
- **RANGE**: Query multiple keys within a specified range
- **BATCH**: Execute multiple operations atomically
- **PUTIF**: Conditional updates with various conditions
- **COMPACT**: Remove deleted records and optimize storage
- **CLEANUP**: Remove expired TTL records

### Educational Components
- **Interactive Tutorial**: Step-by-step guided learning with 12 comprehensive lessons
- **Interactive Terminal**: Execute database commands with history, auto-completion, and syntax highlighting
- **Database Visualizer**: See the internal structure, storage format, and TTL information
- **Performance Monitoring**: Real-time charts and metrics for database operations
- **Multi-User Simulator**: Experience concurrent access and conflict resolution
- **Demo Mode**: Pre-built examples demonstrating database concepts
- **Statistics Panel**: Monitor database size, record counts, and performance metrics

### Technical Implementation
- **Append-only Log**: All writes are appended to maintain durability
- **Hash Map Index**: In-memory index for fast key lookups
- **Bloom Filters**: Fast negative lookups to reduce unnecessary index searches
- **TTL Support**: Automatic expiration of data with cleanup
- **Data Compression**: Automatic compression of large values
- **Checksums**: Data integrity validation for all stored values
- **Crash Recovery**: Automatic index rebuilding on startup
- **Browser Storage**: Uses localStorage to simulate persistent storage
- **ACID Compliance**: Atomic operations with simulated fsync

## 🛠️ Technology Stack

- **Frontend**: React 18 with TypeScript
- **UI Framework**: shadcn/ui components
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **State Management**: React Query for server state
- **Routing**: React Router DOM
- **Icons**: Lucide React
- **Charts**: Recharts for data visualization

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn package manager

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd kv-scratch-main
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to `http://localhost:8080` to access the application

## 🎮 Usage Guide

### Getting Started

1. **Explore the Interface**: The main page provides an overview of database concepts
2. **Try the Demo**: Click through the demo examples to see database operations in action
3. **Use the Terminal**: Execute commands like `PUT user:1 "John Doe"` or `GET user:1`
4. **Watch the Visualizer**: See how your operations affect the database structure

### Available Commands

| Command | Syntax | Description |
|---------|--------|-------------|
| PUT | `PUT <key> <value> [ttl]` | Store a key-value pair with optional TTL |
| GET | `GET <key>` | Retrieve a value by key |
| DELETE | `DELETE <key>` | Remove a key from the database |
| LIST | `LIST` | Show all active keys |
| RANGE | `RANGE <start> [end] [limit]` | Get range of keys |
| BATCH | `BATCH <operations>` | Execute multiple operations |
| PUTIF | `PUTIF <key> <value> <condition>` | Conditional update |
| COMPACT | `COMPACT` | Remove deleted records and optimize storage |
| CLEANUP | `CLEANUP` | Remove expired TTL records |
| STATS | `STATS` | Display database statistics |
| HELP | `HELP` | Show available commands |

### Example Session
```
> PUT user:1 "John Doe"
✓ Stored user:1 = "John Doe"

> PUT user:2 "Jane Smith" 30
✓ Stored user:2 = "Jane Smith" (TTL: 30s)

> RANGE user:1 user:5
Found 2 keys in range:
  user:1 = John Doe
  user:2 = Jane Smith

> BATCH "put user:3 Bob" "put user:4 Alice" "delete temp:1"
✓ Batch operation completed: 3 operations

> PUTIF user:1 "John Smith" equals:John Doe
✓ Conditional update successful: user:1 = John Smith

> STATS
Total Records: 5
Active Keys: 4
Deleted Records: 1
Expired Records: 0
Storage Size: 245 bytes

> CLEANUP
✓ Cleanup complete. Removed 0 expired records.
```

## 🏗️ Architecture

### Database Structure

```
MyDB Database
├── In-Memory Index (HashMap)
│   ├── Key → {offset, timestamp}
│   └── O(1) lookup performance
├── Append-Only Storage (Array)
│   ├── PUT records: {type: 'put', key, value, offset, timestamp}
│   ├── DELETE records: {type: 'delete', key, value: '', offset, timestamp}
│   └── Sequential access for durability
└── Browser Storage (localStorage)
    └── Persistence simulation
```

### Key Concepts Demonstrated

1. **Append-Only Log**: All writes append to the end of the storage file
2. **In-Memory Indexing**: Hash map provides fast key lookups
3. **Crash Recovery**: Index rebuilds by scanning all records on startup
4. **Tombstone Deletion**: Deletes append markers rather than removing data
5. **ACID Properties**: Atomic writes with simulated fsync
6. **Compaction**: Periodic cleanup of deleted records

## 🔧 Development

### Project Structure
```
src/
├── components/
│   ├── DatabaseDemo.tsx      # Interactive demo examples
│   ├── DatabaseVisualizer.tsx # Real-time database visualization
│   ├── Terminal.tsx          # Command-line interface
│   └── ui/                   # shadcn/ui components
├── lib/
│   ├── mydb.ts              # Core database implementation
│   └── utils.ts             # Utility functions
├── pages/
│   ├── Index.tsx            # Main application page
│   └── NotFound.tsx         # 404 error page
└── App.tsx                  # Application root
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run build:dev` - Build in development mode
- `npm run lint` - Run ESLint
- `npm run preview` - Preview production build
- `npm test` - Run unit tests
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Run tests with coverage report

### Adding New Features

1. **Database Operations**: Extend the `MyDB` class in `src/lib/mydb.ts`
2. **UI Components**: Add new components in `src/components/`
3. **Terminal Commands**: Extend the command parser in `src/components/Terminal.tsx`
4. **Visualizations**: Enhance the visualizer in `src/components/DatabaseVisualizer.tsx`

## 🎓 Educational Value

This project serves as an excellent learning resource for:

- **Database Internals**: Understanding how databases work under the hood
- **Storage Engines**: Learning about append-only logs, indexing, and compression
- **ACID Properties**: Seeing atomicity, consistency, isolation, and durability in action
- **Crash Recovery**: Understanding how databases handle failures and rebuild indexes
- **Performance Optimization**: Exploring bloom filters, compression, and memory management
- **Concurrency**: Learning about multi-user scenarios and conflict resolution
- **Data Integrity**: Understanding checksums and data validation
- **TTL Management**: Learning about automatic data expiration
- **Range Queries**: Understanding efficient key range operations
- **Batch Operations**: Learning about atomic multi-operation transactions

## 🤝 Contributing

Contributions are welcome! Areas for improvement include:

- **Advanced Indexing**: B-trees, LSM trees, or skip lists
- **Distributed Features**: Replication, sharding, and consensus protocols
- **Advanced Queries**: Full-text search, geospatial queries, or graph operations
- **Enhanced Security**: Encryption, authentication, and access control
- **Performance Optimizations**: More sophisticated caching and memory management
- **Additional Visualizations**: 3D database structure views or network graphs
- **Integration Examples**: Connecting to real databases (MongoDB, Redis, etc.)
- **Mobile Support**: Progressive Web App features and offline capabilities
- **API Development**: REST or GraphQL endpoints for external access
- **Documentation**: Video tutorials, interactive diagrams, and case studies

## 📄 License

This project is open source and available under the MIT License.

## 🙏 Acknowledgments

- Built with modern React and TypeScript
- UI components from shadcn/ui
- Icons from Lucide React
- Educational database concepts inspired by real-world systems like LevelDB and RocksDB
