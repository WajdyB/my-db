import { useState, useEffect } from 'react';
import { MyDB } from '@/lib/mydb';
import { Terminal } from '@/components/Terminal';
import { DatabaseVisualizer } from '@/components/DatabaseVisualizer';
import { DatabaseDemo } from '@/components/DatabaseDemo';
import { PerformanceChart } from '@/components/PerformanceChart';
import { InteractiveTutorial } from '@/components/InteractiveTutorial';
import { MultiUserSimulator } from '@/components/MultiUserSimulator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Database, Terminal as TerminalIcon, Eye, Cpu, Activity, BookOpen, BarChart3, Users } from 'lucide-react';

const Index = () => {
  const [db] = useState(() => new MyDB());
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    db.open();
  }, [db]);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Database className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-[var(--gradient-primary)] bg-clip-text text-transparent">
                MyDB v2.0
              </h1>
              <p className="text-muted-foreground">Enhanced Educational Key-Value Database</p>
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
              <Cpu className="w-3 h-3 mr-1" />
              Append-Only Storage
            </Badge>
            <Badge variant="secondary" className="bg-accent/10 text-accent border-accent/20">
              <Eye className="w-3 h-3 mr-1" />
              In-Memory Indexing
            </Badge>
            <Badge variant="secondary" className="bg-terminal-success/10 text-terminal-success border-terminal-success/20">
              <TerminalIcon className="w-3 h-3 mr-1" />
              ACID Properties
            </Badge>
            <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-500/20">
              <Activity className="w-3 h-3 mr-1" />
              Performance Monitoring
            </Badge>
            <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
              <BookOpen className="w-3 h-3 mr-1" />
              Interactive Tutorials
            </Badge>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="tutorial" className="space-y-8">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="tutorial" className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Tutorial
            </TabsTrigger>
            <TabsTrigger value="terminal" className="flex items-center gap-2">
              <TerminalIcon className="w-4 h-4" />
              Terminal
            </TabsTrigger>
            <TabsTrigger value="visualization" className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Database
            </TabsTrigger>
            <TabsTrigger value="performance" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Performance
            </TabsTrigger>
            <TabsTrigger value="multi-user" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Multi-User
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tutorial" className="space-y-8">
            {/* Interactive Tutorial */}
            <InteractiveTutorial db={db} onTutorialComplete={handleRefresh} />
            
            {/* Demo Section */}
            <DatabaseDemo db={db} onDemoExecuted={handleRefresh} />
          </TabsContent>

          <TabsContent value="terminal" className="space-y-8">
            {/* Introduction */}
            <Card>
              <CardHeader>
                <CardTitle>Interactive Terminal</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Use the terminal below to interact with the database. Try these commands:
                </p>
                <ul className="text-sm space-y-2 text-muted-foreground">
                  <li>• <code className="bg-muted px-1 rounded">put user:1 "John Doe"</code> - Store a value</li>
                  <li>• <code className="bg-muted px-1 rounded">get user:1</code> - Retrieve a value</li>
                  <li>• <code className="bg-muted px-1 rounded">range user:1 user:5</code> - Get range of keys</li>
                  <li>• <code className="bg-muted px-1 rounded">batch "put user:1 John" "put user:2 Jane"</code> - Batch operations</li>
                  <li>• <code className="bg-muted px-1 rounded">put session:123 "active" 30</code> - Set TTL (30 seconds)</li>
                </ul>
              </CardContent>
            </Card>

            {/* Interactive Terminal */}
            <div key={`terminal-${refreshKey}`}>
              <Terminal db={db} onCommandExecuted={handleRefresh} />
            </div>
          </TabsContent>

          <TabsContent value="visualization" className="space-y-8">
            {/* Database Visualization */}
            <div key={`visualizer-${refreshKey}`}>
              <DatabaseVisualizer db={db} />
            </div>
          </TabsContent>

          <TabsContent value="performance" className="space-y-8">
            {/* Performance Monitoring */}
            <PerformanceChart db={db} />
          </TabsContent>

          <TabsContent value="multi-user" className="space-y-8">
            {/* Multi-User Simulation */}
            <MultiUserSimulator db={db} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Index;
