import { useState, useRef, useEffect } from 'react';
import { MyDB } from '@/lib/mydb';

interface TerminalProps {
  db: MyDB;
  onCommandExecuted?: () => void;
}

interface TerminalLine {
  type: 'command' | 'output' | 'error';
  content: string;
  timestamp: Date;
}

export const Terminal = ({ db, onCommandExecuted }: TerminalProps) => {
  const [history, setHistory] = useState<TerminalLine[]>([
    {
      type: 'output',
      content: 'MyDB v2.0 - Enhanced Educational Key-Value Database',
      timestamp: new Date()
    },
    {
      type: 'output',
      content: 'Type "help" for available commands',
      timestamp: new Date()
    }
  ]);
  const [currentCommand, setCurrentCommand] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionIndex, setSuggestionIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const terminalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [history]);

  const addLine = (type: TerminalLine['type'], content: string) => {
    setHistory(prev => [...prev, {
      type,
      content,
      timestamp: new Date()
    }]);
  };

  const executeCommand = (command: string) => {
    const trimmed = command.trim();
    if (!trimmed) return;

    // Add command to history
    addLine('command', `$ mydb ${trimmed}`);
    
    // Add to command history
    setCommandHistory(prev => [trimmed, ...prev.slice(0, 49)]); // Keep last 50 commands
    setHistoryIndex(-1);
    setSuggestions([]);

    // Parse command
    const parts = trimmed.split(' ');
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    try {
      switch (cmd) {
        case 'help':
          addLine('output', 'Available commands:');
          addLine('output', '  put <key> <value> [ttl]     - Store a key-value pair (optional TTL in seconds)');
          addLine('output', '  get <key>                    - Retrieve value for key');
          addLine('output', '  delete <key>                 - Delete a key');
          addLine('output', '  list                         - List all keys');
          addLine('output', '  range <start> [end] [limit]  - Get range of keys');
          addLine('output', '  batch <operations>           - Execute multiple operations');
          addLine('output', '  putif <key> <value> <cond>   - Conditional update');
          addLine('output', '  stats                        - Show database statistics');
          addLine('output', '  compact                      - Compact database');
          addLine('output', '  cleanup                      - Remove expired records');
          addLine('output', '  clear                        - Clear terminal');
          break;

        case 'put':
          if (args.length < 2) {
            addLine('error', 'Usage: put <key> <value> [ttl_seconds]');
            break;
          }
          const key = args[0];
          const value = args.slice(1, -1).join(' ');
          const ttlArg = args[args.length - 1];
          
          // Check if last argument is a number (TTL)
          const ttl = !isNaN(Number(ttlArg)) ? Number(ttlArg) * 1000 : undefined;
          const finalValue = !isNaN(Number(ttlArg)) ? value : args.slice(1).join(' ');
          
          db.put(key, finalValue, ttl);
          const ttlMsg = ttl ? ` (TTL: ${ttl/1000}s)` : '';
          addLine('output', `Stored: ${key} = ${finalValue}${ttlMsg}`);
          break;

        case 'get':
          if (args.length !== 1) {
            addLine('error', 'Usage: get <key>');
            break;
          }
          const result = db.get(args[0]);
          if (result !== null) {
            addLine('output', result);
          } else {
            addLine('error', 'Not found');
          }
          break;

        case 'delete':
          if (args.length !== 1) {
            addLine('error', 'Usage: delete <key>');
            break;
          }
          const deleted = db.delete(args[0]);
          if (deleted) {
            addLine('output', `Deleted: ${args[0]}`);
          } else {
            addLine('error', 'Key not found');
          }
          break;

        case 'list':
          const keys = db.list();
          if (keys.length === 0) {
            addLine('output', 'Database is empty');
          } else {
            addLine('output', `Keys (${keys.length}):`);
            keys.forEach(k => addLine('output', `  ${k}`));
          }
          break;

        case 'stats':
          const stats = db.getStats();
          addLine('output', 'Database Statistics:');
          addLine('output', `  Total records: ${stats.totalRecords}`);
          addLine('output', `  Active keys: ${stats.activeKeys}`);
          addLine('output', `  Deleted records: ${stats.deletedRecords}`);
          addLine('output', `  Expired records: ${stats.expiredRecords}`);
          addLine('output', `  Storage size: ${stats.storageSize} bytes`);
          break;

        case 'compact':
          const removed = db.compact();
          addLine('output', `Compaction complete. Removed ${removed} obsolete records.`);
          break;

        case 'range':
          if (args.length < 1) {
            addLine('error', 'Usage: range <start_key> [end_key] [limit]');
            break;
          }
          const startKey = args[0];
          const endKey = args[1];
          const limit = args[2] ? parseInt(args[2]) : undefined;
          
          const rangeResults = db.range(startKey, endKey, limit);
          if (rangeResults.length === 0) {
            addLine('output', 'No keys found in range');
          } else {
            addLine('output', `Found ${rangeResults.length} keys in range:`);
            rangeResults.forEach(({key, value}) => {
              addLine('output', `  ${key} = ${value}`);
            });
          }
          break;

        case 'batch':
          if (args.length < 1) {
            addLine('error', 'Usage: batch <operation1> <operation2> ...');
            addLine('output', 'Example: batch "put user:1 John" "put user:2 Jane" "delete temp:1"');
            break;
          }
          
          try {
            const operations: Array<{type: 'put' | 'delete', key: string, value?: string}> = [];
            
            for (const arg of args) {
              const parts = arg.split(' ');
              const opType = parts[0].toLowerCase();
              
              if (opType === 'put' && parts.length >= 3) {
                operations.push({
                  type: 'put',
                  key: parts[1],
                  value: parts.slice(2).join(' ')
                });
              } else if (opType === 'delete' && parts.length >= 2) {
                operations.push({
                  type: 'delete',
                  key: parts[1]
                });
              } else {
                throw new Error(`Invalid operation: ${arg}`);
              }
            }
            
            const success = db.batch(operations);
            if (success) {
              addLine('output', `Batch operation completed: ${operations.length} operations`);
            } else {
              addLine('error', 'Batch operation failed');
            }
          } catch (error) {
            addLine('error', `Batch error: ${error instanceof Error ? error.message : 'Unknown error'}`);
          }
          break;

        case 'putif':
          if (args.length < 3) {
            addLine('error', 'Usage: putif <key> <value> <condition>');
            addLine('output', 'Conditions: exists, not_exists, equals:<value>');
            break;
          }
          
          const putifKey = args[0];
          const putifValue = args[1];
          const condition = args[2];
          
          let parsedCondition: 'exists' | 'not_exists' | {equals: string};
          
          if (condition === 'exists') {
            parsedCondition = 'exists';
          } else if (condition === 'not_exists') {
            parsedCondition = 'not_exists';
          } else if (condition.startsWith('equals:')) {
            parsedCondition = { equals: condition.substring(7) };
          } else {
            addLine('error', 'Invalid condition. Use: exists, not_exists, or equals:<value>');
            break;
          }
          
          const putifSuccess = db.putIf(putifKey, putifValue, parsedCondition);
          if (putifSuccess) {
            addLine('output', `Conditional update successful: ${putifKey} = ${putifValue}`);
          } else {
            addLine('output', `Condition not met for key: ${putifKey}`);
          }
          break;

        case 'cleanup':
          const cleaned = db.cleanup();
          addLine('output', `Cleanup complete. Removed ${cleaned} expired records.`);
          break;

        case 'clear':
          setHistory([
            {
              type: 'output',
              content: 'MyDB v1.0 - Minimal Persistent Key-Value Database',
              timestamp: new Date()
            }
          ]);
          break;

        default:
          addLine('error', `Unknown command: ${cmd}. Type "help" for available commands.`);
      }
    } catch (error) {
      addLine('error', `Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    onCommandExecuted?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      executeCommand(currentCommand);
      setCurrentCommand('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setCurrentCommand(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setCurrentCommand(commandHistory[newIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setCurrentCommand('');
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      handleTabCompletion();
    } else if (e.key === 'Escape') {
      setSuggestions([]);
      setSuggestionIndex(-1);
    }
  };

  const handleTabCompletion = () => {
    const parts = currentCommand.split(' ');
    const currentWord = parts[parts.length - 1];
    
    if (parts.length === 1) {
      // Command completion
      const commands = ['put', 'get', 'delete', 'list', 'range', 'batch', 'putif', 'stats', 'compact', 'cleanup', 'help', 'clear'];
      const matches = commands.filter(cmd => cmd.startsWith(currentWord));
      
      if (matches.length === 1) {
        setCurrentCommand(matches[0] + ' ');
      } else if (matches.length > 1) {
        setSuggestions(matches);
        setSuggestionIndex(0);
      }
    } else if (parts[0] === 'get' || parts[0] === 'delete') {
      // Key completion
      const keys = db.list();
      const matches = keys.filter(key => key.startsWith(currentWord));
      
      if (matches.length === 1) {
        parts[parts.length - 1] = matches[0];
        setCurrentCommand(parts.join(' ') + ' ');
      } else if (matches.length > 1) {
        setSuggestions(matches);
        setSuggestionIndex(0);
      }
    }
  };

  const getLineClass = (type: TerminalLine['type']) => {
    switch (type) {
      case 'command':
        return 'text-terminal-accent font-mono';
      case 'error':
        return 'text-terminal-error font-mono';
      case 'output':
        return 'text-terminal-text font-mono';
    }
  };

  return (
    <div className="bg-terminal rounded-lg border border-border shadow-[var(--shadow-terminal)] overflow-hidden">
      <div className="bg-muted px-4 py-2 border-b border-border">
        <h3 className="text-sm font-medium text-foreground">MyDB Terminal</h3>
      </div>
      
      <div 
        ref={terminalRef}
        className="h-96 overflow-y-auto p-4 bg-[var(--gradient-terminal)]"
      >
        {history.map((line, index) => (
          <div key={index} className={`mb-1 ${getLineClass(line.type)}`}>
            {line.content}
          </div>
        ))}
        
        <div className="flex items-center mt-2">
          <span className="text-terminal-accent font-mono">$ mydb </span>
          <input
            ref={inputRef}
            type="text"
            value={currentCommand}
            onChange={(e) => setCurrentCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1 bg-transparent text-terminal-text font-mono outline-none ml-1"
            placeholder="Type a command... (Tab for completion, ↑↓ for history)"
            autoFocus
          />
        </div>
        
        {/* Suggestions */}
        {suggestions.length > 0 && (
          <div className="mt-2 p-2 bg-muted rounded border">
            <div className="text-xs text-muted-foreground mb-1">Suggestions:</div>
            {suggestions.map((suggestion, index) => (
              <div 
                key={index} 
                className={`text-sm cursor-pointer p-1 rounded ${
                  index === suggestionIndex ? 'bg-primary text-primary-foreground' : 'hover:bg-accent'
                }`}
                onClick={() => {
                  const parts = currentCommand.split(' ');
                  parts[parts.length - 1] = suggestion;
                  setCurrentCommand(parts.join(' ') + ' ');
                  setSuggestions([]);
                  setSuggestionIndex(-1);
                }}
              >
                {suggestion}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};