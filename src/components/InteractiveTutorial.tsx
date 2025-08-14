import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { MyDB } from '@/lib/mydb';
import { 
  BookOpen, 
  Play, 
  SkipForward, 
  RotateCcw, 
  CheckCircle, 
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Lightbulb,
  Database,
  Zap,
  Shield
} from 'lucide-react';

interface TutorialStep {
  id: string;
  title: string;
  description: string;
  concept: string;
  command?: string;
  expectedOutput?: string;
  explanation: string;
  completed: boolean;
}

interface InteractiveTutorialProps {
  db: MyDB;
  onTutorialComplete?: () => void;
}

export const InteractiveTutorial = ({ db, onTutorialComplete }: InteractiveTutorialProps) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const tutorialSteps: TutorialStep[] = [
    {
      id: 'intro',
      title: 'Welcome to MyDB',
      description: 'Learn the fundamentals of key-value databases',
      concept: 'Database Basics',
      explanation: 'A key-value database stores data as pairs of keys and values. Think of it like a dictionary where you look up words (keys) to find their definitions (values).',
      completed: false
    },
    {
      id: 'put',
      title: 'Storing Data',
      description: 'Learn how to store key-value pairs',
      concept: 'PUT Operation',
      command: 'put user:1 "John Doe"',
      expectedOutput: 'Stored: user:1 = John Doe',
      explanation: 'The PUT operation stores a new key-value pair or updates an existing one. This is the primary way to write data to the database.',
      completed: false
    },
    {
      id: 'get',
      title: 'Retrieving Data',
      description: 'Learn how to retrieve values by key',
      concept: 'GET Operation',
      command: 'get user:1',
      expectedOutput: 'John Doe',
      explanation: 'The GET operation retrieves a value using its key. This is an O(1) operation thanks to our in-memory index.',
      completed: false
    },
    {
      id: 'list',
      title: 'Listing Keys',
      description: 'See all keys in the database',
      concept: 'LIST Operation',
      command: 'list',
      expectedOutput: 'Keys (1):\n  user:1',
      explanation: 'The LIST operation shows all active keys in the database. This is useful for exploring your data.',
      completed: false
    },
    {
      id: 'delete',
      title: 'Deleting Data',
      description: 'Learn about tombstone deletion',
      concept: 'DELETE Operation',
      command: 'delete user:1',
      expectedOutput: 'Deleted: user:1',
      explanation: 'DELETE operations use tombstones - special markers that indicate a key has been deleted. This maintains the append-only nature of the storage.',
      completed: false
    },
    {
      id: 'range',
      title: 'Range Queries',
      description: 'Query multiple keys at once',
      concept: 'RANGE Operation',
      command: 'range user:1 user:5',
      expectedOutput: 'Found 3 keys in range:\n  user:1 = John\n  user:2 = Jane\n  user:3 = Bob',
      explanation: 'RANGE queries allow you to retrieve multiple key-value pairs within a specified range. This is useful for batch operations.',
      completed: false
    },
    {
      id: 'batch',
      title: 'Batch Operations',
      description: 'Execute multiple operations atomically',
      concept: 'BATCH Operation',
      command: 'batch "put user:1 John" "put user:2 Jane" "put user:3 Bob"',
      expectedOutput: 'Batch operation completed: 3 operations',
      explanation: 'BATCH operations allow you to execute multiple PUT/DELETE operations atomically - either all succeed or all fail.',
      completed: false
    },
    {
      id: 'ttl',
      title: 'Time-to-Live',
      description: 'Set expiration for data',
      concept: 'TTL Feature',
      command: 'put session:123 "active" 30',
      expectedOutput: 'Stored: session:123 = active (TTL: 30s)',
      explanation: 'TTL (Time-to-Live) allows you to set automatic expiration for data. After the specified time, the data is automatically removed.',
      completed: false
    },
    {
      id: 'compression',
      title: 'Data Compression',
      description: 'Learn about storage optimization',
      concept: 'Compression',
      command: 'put large:data "very long repeated text very long repeated text very long repeated text"',
      expectedOutput: 'Stored: large:data = very long repeated text very long repeated text very long repeated text',
      explanation: 'Large values are automatically compressed to save storage space. The compression is transparent - you always get back the original data.',
      completed: false
    },
    {
      id: 'integrity',
      title: 'Data Integrity',
      description: 'Checksums and validation',
      concept: 'Data Integrity',
      command: 'put secure:key "sensitive data"',
      expectedOutput: 'Stored: secure:key = sensitive data',
      explanation: 'Every stored value includes a checksum for data integrity. If data corruption is detected, the operation fails safely.',
      completed: false
    },
    {
      id: 'performance',
      title: 'Performance Features',
      description: 'Bloom filters and optimization',
      concept: 'Performance',
      command: 'get nonexistent:key',
      expectedOutput: 'Not found',
      explanation: 'Bloom filters provide fast negative lookups - if a key doesn\'t exist, we can tell you immediately without checking the full index.',
      completed: false
    },
    {
      id: 'conclusion',
      title: 'Congratulations!',
      description: 'You\'ve learned the fundamentals of MyDB',
      concept: 'Database Mastery',
      explanation: 'You now understand the core concepts of key-value databases: storage, indexing, compression, integrity, and performance optimization.',
      completed: false
    }
  ];

  const startTutorial = () => {
    setIsActive(true);
    setCurrentStep(0);
    // Clear database for tutorial
    localStorage.removeItem('mydb_records');
    db.open();
  };

  const nextStep = () => {
    if (currentStep < tutorialSteps.length - 1) {
      setCurrentStep(currentStep + 1);
      setShowHint(false);
    } else {
      completeTutorial();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      setShowHint(false);
    }
  };

  const completeTutorial = () => {
    setIsActive(false);
    onTutorialComplete?.();
  };

  const skipTutorial = () => {
    setIsActive(false);
  };

  const executeStepCommand = () => {
    const step = tutorialSteps[currentStep];
    if (step.command) {
      // Simulate command execution
      const parts = step.command.split(' ');
      const cmd = parts[0];
      const args = parts.slice(1);
      
      // Execute the command
      if (cmd === 'put') {
        const key = args[0];
        const value = args.slice(1, -1).join(' ');
        const ttl = !isNaN(Number(args[args.length - 1])) ? Number(args[args.length - 1]) * 1000 : undefined;
        const finalValue = !isNaN(Number(args[args.length - 1])) ? value : args.slice(1).join(' ');
        db.put(key, finalValue, ttl);
      } else if (cmd === 'get') {
        db.get(args[0]);
      } else if (cmd === 'delete') {
        db.delete(args[0]);
      } else if (cmd === 'list') {
        db.list();
      } else if (cmd === 'range') {
        db.range(args[0], args[1]);
      } else if (cmd === 'batch') {
        const operations = args.map(arg => {
          const parts = arg.split(' ');
          if (parts[0] === 'put') {
            return { type: 'put' as const, key: parts[1], value: parts.slice(2).join(' ') };
          } else {
            return { type: 'delete' as const, key: parts[1] };
          }
        });
        db.batch(operations);
      }
    }
  };

  const currentStepData = tutorialSteps[currentStep];
  const progress = ((currentStep + 1) / tutorialSteps.length) * 100;

  if (!isActive) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Interactive Tutorial
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <div className="text-2xl font-bold">Learn Database Fundamentals</div>
            <p className="text-muted-foreground">
              Follow this interactive tutorial to learn about key-value databases, 
              storage engines, and performance optimization.
            </p>
            <div className="flex justify-center gap-4">
              <Button onClick={startTutorial} className="flex items-center gap-2">
                <Play className="w-4 h-4" />
                Start Tutorial
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Tutorial Progress
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={skipTutorial}>
                Skip Tutorial
              </Button>
            </div>
          </div>
          <Progress value={progress} className="w-full" />
          <div className="text-sm text-muted-foreground">
            Step {currentStep + 1} of {tutorialSteps.length}
          </div>
        </CardHeader>
      </Card>

      {/* Current Step */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              {currentStepData.concept}
            </Badge>
            <CardTitle className="text-xl">{currentStepData.title}</CardTitle>
          </div>
          <p className="text-muted-foreground">{currentStepData.description}</p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Concept Explanation */}
          <div className="bg-muted p-4 rounded-lg">
            <div className="flex items-start gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-500 mt-0.5" />
              <div>
                <div className="font-semibold mb-2">Concept</div>
                <p className="text-sm">{currentStepData.explanation}</p>
              </div>
            </div>
          </div>

          {/* Command Section */}
          {currentStepData.command && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">Try This Command:</h4>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setShowHint(!showHint)}
                >
                  {showHint ? 'Hide Hint' : 'Show Hint'}
                </Button>
              </div>
              
              <div className="bg-terminal p-4 rounded-lg font-mono text-sm">
                <div className="text-terminal-accent">$ mydb {currentStepData.command}</div>
                {showHint && currentStepData.expectedOutput && (
                  <div className="text-terminal-text mt-2">
                    Expected output:
                    <div className="text-terminal-success ml-2">
                      {currentStepData.expectedOutput}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button onClick={executeStepCommand} className="flex items-center gap-2">
                  <Play className="w-4 h-4" />
                  Execute Command
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowHint(!showHint)}
                  className="flex items-center gap-2"
                >
                  {showHint ? 'Hide' : 'Show'} Expected Output
                </Button>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={prevStep}
              disabled={currentStep === 0}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </Button>
            
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                onClick={skipTutorial}
                className="flex items-center gap-2"
              >
                <SkipForward className="w-4 h-4" />
                Skip
              </Button>
              <Button 
                onClick={nextStep}
                className="flex items-center gap-2"
              >
                {currentStep === tutorialSteps.length - 1 ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Complete
                  </>
                ) : (
                  <>
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Reference */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Reference</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="font-semibold">Basic Commands:</div>
              <div className="font-mono">put &lt;key&gt; &lt;value&gt; [ttl]</div>
              <div className="font-mono">get &lt;key&gt;</div>
              <div className="font-mono">delete &lt;key&gt;</div>
              <div className="font-mono">list</div>
            </div>
            <div className="space-y-2">
              <div className="font-semibold">Advanced Commands:</div>
              <div className="font-mono">range &lt;start&gt; [end] [limit]</div>
              <div className="font-mono">batch &lt;operations&gt;</div>
              <div className="font-mono">putif &lt;key&gt; &lt;value&gt; &lt;condition&gt;</div>
              <div className="font-mono">stats</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
