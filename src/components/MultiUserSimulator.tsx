import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MyDB } from '@/lib/mydb';
import { 
  Users, 
  UserPlus, 
  UserMinus, 
  MessageSquare, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface User {
  id: string;
  name: string;
  color: string;
  isActive: boolean;
  lastActivity: Date;
  operations: Operation[];
}

interface Operation {
  id: string;
  type: 'put' | 'get' | 'delete';
  key: string;
  value?: string;
  timestamp: Date;
  status: 'pending' | 'success' | 'conflict' | 'error';
  message: string;
}

interface MultiUserSimulatorProps {
  db: MyDB;
}

export const MultiUserSimulator = ({ db }: MultiUserSimulatorProps) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [conflicts, setConflicts] = useState<Operation[]>([]);
  const [simulationSpeed, setSimulationSpeed] = useState(2000);
  const intervalRef = useRef<NodeJS.Timeout>();

  const colors = [
    'bg-blue-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500', 
    'bg-red-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'
  ];

  const addUser = () => {
    const newUser: User = {
      id: `user_${Date.now()}`,
      name: `User ${users.length + 1}`,
      color: colors[users.length % colors.length],
      isActive: true,
      lastActivity: new Date(),
      operations: []
    };
    setUsers(prev => [...prev, newUser]);
  };

  const removeUser = (userId: string) => {
    setUsers(prev => prev.filter(user => user.id !== userId));
  };

  const generateRandomOperation = (user: User): Operation => {
    const operationTypes: Array<'put' | 'get' | 'delete'> = ['put', 'get', 'delete'];
    const type = operationTypes[Math.floor(Math.random() * operationTypes.length)];
    const key = `key_${Math.floor(Math.random() * 10)}`;
    const value = type === 'put' ? `value_${Math.floor(Math.random() * 1000)}` : undefined;
    
    return {
      id: `op_${Date.now()}_${Math.random()}`,
      type,
      key,
      value,
      timestamp: new Date(),
      status: 'pending',
      message: ''
    };
  };

  const executeOperation = (user: User, operation: Operation): Operation => {
    try {
      switch (operation.type) {
        case 'put':
          if (operation.value) {
            // Simulate potential conflict
            const existingValue = db.get(operation.key);
            if (existingValue && Math.random() < 0.3) {
              return {
                ...operation,
                status: 'conflict',
                message: `Conflict: Key ${operation.key} was modified by another user`
              };
            }
            db.put(operation.key, operation.value);
            return {
              ...operation,
              status: 'success',
              message: `Stored ${operation.key} = ${operation.value}`
            };
          }
          break;
        case 'get':
          const value = db.get(operation.key);
          return {
            ...operation,
            status: value ? 'success' : 'error',
            message: value ? `Retrieved ${operation.key} = ${value}` : `Key ${operation.key} not found`
          };
        case 'delete':
          const deleted = db.delete(operation.key);
          return {
            ...operation,
            status: deleted ? 'success' : 'error',
            message: deleted ? `Deleted ${operation.key}` : `Key ${operation.key} not found`
          };
      }
    } catch (error) {
      return {
        ...operation,
        status: 'error',
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
    
    return {
      ...operation,
      status: 'error',
      message: 'Invalid operation'
    };
  };

  const simulateUserActivity = () => {
    setUsers(prev => prev.map(user => {
      if (!user.isActive) return user;
      
      const operation = generateRandomOperation(user);
      const result = executeOperation(user, operation);
      
      // Track conflicts
      if (result.status === 'conflict') {
        setConflicts(prevConflicts => [...prevConflicts, result]);
      }
      
      return {
        ...user,
        lastActivity: new Date(),
        operations: [...user.operations.slice(-4), result] // Keep last 5 operations
      };
    }));
  };

  const startSimulation = () => {
    if (users.length === 0) {
      addUser();
      addUser();
    }
    
    setIsSimulating(true);
    intervalRef.current = setInterval(simulateUserActivity, simulationSpeed);
  };

  const stopSimulation = () => {
    setIsSimulating(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  };

  const clearConflicts = () => {
    setConflicts([]);
  };

  const resetSimulation = () => {
    stopSimulation();
    setUsers([]);
    setConflicts([]);
    localStorage.removeItem('mydb_records');
    db.open();
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const getStatusIcon = (status: Operation['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'conflict':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5" />
            Multi-User Simulation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <Button 
              onClick={isSimulating ? stopSimulation : startSimulation}
              className={isSimulating ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}
            >
              {isSimulating ? 'Stop Simulation' : 'Start Simulation'}
            </Button>
            
            <Button onClick={addUser} variant="outline">
              <UserPlus className="w-4 h-4 mr-2" />
              Add User
            </Button>
            
            <Button onClick={resetSimulation} variant="outline">
              Reset
            </Button>
            
            <div className="flex items-center gap-2">
              <Label htmlFor="speed">Speed (ms):</Label>
              <Input
                id="speed"
                type="number"
                value={simulationSpeed}
                onChange={(e) => setSimulationSpeed(Number(e.target.value))}
                className="w-20"
                min="500"
                max="10000"
                step="500"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Users */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {users.map(user => (
          <Card key={user.id} className={!user.isActive ? 'opacity-50' : ''}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${user.color}`} />
                  <CardTitle className="text-base">{user.name}</CardTitle>
                  <Badge variant={user.isActive ? 'default' : 'secondary'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeUser(user.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  <UserMinus className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-xs text-muted-foreground">
                Last activity: {user.lastActivity.toLocaleTimeString()}
              </div>
              
              <div className="space-y-2">
                <div className="text-sm font-semibold">Recent Operations:</div>
                {user.operations.length === 0 ? (
                  <div className="text-xs text-muted-foreground">No operations yet</div>
                ) : (
                  user.operations.map(op => (
                    <div key={op.id} className="flex items-center gap-2 text-xs">
                      {getStatusIcon(op.status)}
                      <span className="font-mono">{op.type} {op.key}</span>
                      {op.value && <span className="text-muted-foreground">= {op.value}</span>}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Conflicts Panel */}
      {conflicts.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                Conflicts Detected ({conflicts.length})
              </CardTitle>
              <Button onClick={clearConflicts} variant="outline" size="sm">
                Clear
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {conflicts.map(conflict => (
                <div key={conflict.id} className="flex items-center gap-2 p-2 bg-orange-50 rounded border">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  <div className="text-sm">
                    <span className="font-semibold">{conflict.type.toUpperCase()} {conflict.key}</span>
                    <div className="text-muted-foreground">{conflict.message}</div>
                    <div className="text-xs text-muted-foreground">
                      {conflict.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Simulation Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{users.length}</div>
              <div className="text-sm text-muted-foreground">Active Users</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {users.reduce((total, user) => total + user.operations.filter(op => op.status === 'success').length, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Successful Operations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{conflicts.length}</div>
              <div className="text-sm text-muted-foreground">Conflicts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {users.reduce((total, user) => total + user.operations.filter(op => op.status === 'error').length, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
