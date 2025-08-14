import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MyDB } from '@/lib/mydb';
import { Play, RotateCcw } from 'lucide-react';

interface DatabaseDemoProps {
  db: MyDB;
  onDemoExecuted?: () => void;
}

export const DatabaseDemo = ({ db, onDemoExecuted }: DatabaseDemoProps) => {
  const runBasicDemo = () => {
    // Clear existing data
    localStorage.removeItem('mydb_records');
    
    // Create a fresh database instance
    const freshDb = new MyDB();
    
    // Demonstrate basic operations
    freshDb.put('name', 'Alice');
    freshDb.put('age', '25');
    freshDb.put('city', 'San Francisco');
    
    // Update a value
    freshDb.put('age', '26');
    
    // Add more data
    freshDb.put('occupation', 'Software Engineer');
    freshDb.put('language', 'TypeScript');
    
    // Delete a key
    freshDb.delete('city');
    
    // Add final data
    freshDb.put('status', 'Active');
    
    onDemoExecuted?.();
  };

  const runCrashRecoveryDemo = () => {
    // Simulate a database with some operations
    localStorage.removeItem('mydb_records');
    
    const freshDb = new MyDB();
    
    // Initial data
    freshDb.put('user:1', 'John Doe');
    freshDb.put('user:2', 'Jane Smith');
    freshDb.put('config:theme', 'dark');
    
    // Simulate updates
    freshDb.put('user:1', 'John Smith'); // Name change
    freshDb.delete('user:2'); // User deletion
    
    // More operations
    freshDb.put('config:lang', 'en');
    freshDb.put('session:123', 'active');
    freshDb.delete('config:theme');
    
    // Final state
    freshDb.put('config:theme', 'light');
    freshDb.put('user:3', 'Alice Johnson');
    
    onDemoExecuted?.();
  };

  const clearDatabase = () => {
    localStorage.removeItem('mydb_records');
    onDemoExecuted?.();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Interactive Demos</CardTitle>
        <p className="text-sm text-muted-foreground">
          Run predefined scenarios to see how MyDB works
        </p>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-3 gap-4">
          <Button 
            onClick={runBasicDemo}
            className="h-auto p-4 flex flex-col items-center gap-2"
            variant="outline"
          >
            <Play className="w-5 h-5" />
            <div className="text-center">
              <div className="font-semibold">Basic Operations</div>
              <div className="text-xs text-muted-foreground">
                PUT, GET, DELETE demo
              </div>
            </div>
          </Button>

          <Button 
            onClick={runCrashRecoveryDemo}
            className="h-auto p-4 flex flex-col items-center gap-2"
            variant="outline"
          >
            <Play className="w-5 h-5" />
            <div className="text-center">
              <div className="font-semibold">Crash Recovery</div>
              <div className="text-xs text-muted-foreground">
                Index rebuild simulation
              </div>
            </div>
          </Button>

          <Button 
            onClick={clearDatabase}
            className="h-auto p-4 flex flex-col items-center gap-2"
            variant="outline"
          >
            <RotateCcw className="w-5 h-5" />
            <div className="text-center">
              <div className="font-semibold">Clear Database</div>
              <div className="text-xs text-muted-foreground">
                Start fresh
              </div>
            </div>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};