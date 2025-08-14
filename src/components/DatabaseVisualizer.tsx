import { MyDB, DatabaseRecord, IndexEntry } from '@/lib/mydb';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface DatabaseVisualizerProps {
  db: MyDB;
}

export const DatabaseVisualizer = ({ db }: DatabaseVisualizerProps) => {
  const records = db.getRecords();
  const index = db.getIndex();
  const stats = db.getStats();

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const RecordComponent = ({ record, index }: { record: DatabaseRecord; index: number }) => (
    <div className="flex items-center gap-3 p-3 bg-card rounded-lg border">
      <Badge 
        variant={record.type === 'put' ? 'default' : 'destructive'}
        className={record.type === 'put' ? 'bg-data-put text-primary-foreground' : 'bg-data-delete text-destructive-foreground'}
      >
        {record.type.toUpperCase()}
      </Badge>
      
      <div className="flex-1 font-mono text-sm">
        <div className="flex items-center gap-2">
          <span className="text-data-key font-semibold">{record.key}</span>
          {record.type === 'put' && (
            <>
              <span className="text-muted-foreground">=</span>
              <span className="text-data-value">{record.value}</span>
            </>
          )}
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          Offset: {record.offset} | {new Date(record.timestamp).toLocaleTimeString()}
          {record.ttl && (
            <span className="ml-2 text-orange-500">
              | TTL: {new Date(record.ttl).toLocaleTimeString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  const IndexComponent = ({ entries }: { entries: [string, IndexEntry][] }) => (
    <div className="space-y-2">
      {entries.map(([key, entry]) => (
        <div key={key} className="flex items-center justify-between p-2 bg-muted rounded">
          <span className="font-mono text-data-key font-semibold">{key}</span>
          <div className="text-xs text-muted-foreground">
            → Offset {entry.offset}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Database Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{stats.totalRecords}</div>
              <div className="text-sm text-muted-foreground">Total Records</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-terminal-success">{stats.activeKeys}</div>
              <div className="text-sm text-muted-foreground">Active Keys</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-terminal-error">{stats.deletedRecords}</div>
              <div className="text-sm text-muted-foreground">Deleted Records</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-500">{stats.expiredRecords}</div>
              <div className="text-sm text-muted-foreground">Expired Records</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-terminal-accent">{formatBytes(stats.storageSize)}</div>
              <div className="text-sm text-muted-foreground">Storage Size</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Storage File View */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Storage File (mydb.data)</CardTitle>
            <p className="text-sm text-muted-foreground">
              Append-only file showing all records in chronological order
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {records.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  No records yet. Try adding some data!
                </div>
              ) : (
                records.map((record, index) => (
                  <RecordComponent key={index} record={record} index={index} />
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* In-Memory Index */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">In-Memory Index</CardTitle>
            <p className="text-sm text-muted-foreground">
              Hash map pointing to the latest value location for each key
            </p>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-y-auto">
              {index.size === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  Index is empty
                </div>
              ) : (
                <IndexComponent entries={Array.from(index.entries())} />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Storage Format Explanation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Storage Format Specification</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Record Format:</h4>
              <div className="font-mono text-sm bg-muted p-3 rounded">
                [record_type:1 byte][key_length:4 bytes][value_length:4 bytes][key_bytes][value_bytes]
              </div>
            </div>
            
            <Separator />
            
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Record Types:</h4>
                <ul className="text-sm space-y-1">
                  <li><Badge className="bg-data-put text-primary-foreground mr-2">0</Badge>PUT operation</li>
                  <li><Badge variant="destructive" className="mr-2">1</Badge>DELETE operation (tombstone)</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold mb-2">Key Properties:</h4>
                <ul className="text-sm space-y-1">
                  <li>• UTF-8 string encoding</li>
                  <li>• Little-endian integers</li>
                  <li>• Atomic writes with fsync</li>
                  <li>• Crash recovery via sequential scan</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};