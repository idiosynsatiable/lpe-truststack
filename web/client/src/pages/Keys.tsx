import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { getLoginUrl } from "@/const";
import { Copy, Key, RefreshCw, Shield } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useState } from "react";

export default function Keys() {
  const { user, isAuthenticated, loading } = useAuth();
  const [currentKey] = useState("pk_live_1234567890abcdef");
  const [keyHistory] = useState([
    { key: "pk_live_1234567890abcdef", created: "2026-01-11", status: "active" },
    { key: "pk_live_0987654321fedcba", created: "2025-12-01", status: "rotated" },
  ]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = getLoginUrl();
    return null;
  }

  const handleRotateKey = () => {
    toast.success("Key rotation initiated. This process may take a few minutes.");
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(currentKey);
    toast.success("Public key copied to clipboard");
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Navigation */}
      <nav className="border-b bg-white dark:bg-slate-900">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/portal">
            <div className="flex items-center gap-2 cursor-pointer">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="font-bold">LPE-TrustStack</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/portal">
              <Button variant="ghost" size="sm">Back to Portal</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-2">Key Management</h1>
        <p className="text-muted-foreground mb-8">
          Manage your license signing keys and rotation schedule
        </p>

        {/* Current Key */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Current Signing Key</CardTitle>
            <CardDescription>Active public key for license verification</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 bg-slate-100 dark:bg-slate-800 rounded">
                <Key className="h-5 w-5 text-blue-600" />
                <code className="flex-1 text-sm font-mono">{currentKey}</code>
                <Button onClick={handleCopyKey} variant="ghost" size="sm">
                  <Copy className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Created</span>
                  <p className="text-sm">January 11, 2026</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Status</span>
                  <span className="text-sm px-2 py-1 bg-green-100 text-green-800 rounded">Active</span>
                </div>
              </div>

              <div className="pt-4 border-t">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Rotate Key
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Rotate Signing Key?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will generate a new signing key and invalidate the current one. 
                        All active licenses will need to be re-issued. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleRotateKey}>
                        Rotate Key
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Key History */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Key History</CardTitle>
            <CardDescription>Previous signing keys and rotation events</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {keyHistory.map((item, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded">
                  <div className="flex items-center gap-3">
                    <Key className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <code className="text-sm font-mono">{item.key}</code>
                      <p className="text-xs text-muted-foreground">Created {item.created}</p>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${
                    item.status === "active" 
                      ? "bg-green-100 text-green-800" 
                      : "bg-gray-100 text-gray-800"
                  }`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Rotation Guidelines */}
        <Card>
          <CardHeader>
            <CardTitle>Key Rotation Guidelines</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="font-semibold">•</span>
                <span>Rotate keys on a regular schedule (recommended: annually)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">•</span>
                <span>Rotate immediately if you suspect a key compromise</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">•</span>
                <span>All active licenses will be automatically re-issued after rotation</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">•</span>
                <span>Update all PaaSN nodes with the new public key after rotation</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">•</span>
                <span>Follow the key rotation runbook for detailed procedures</span>
              </li>
            </ul>
            <Button variant="link" className="mt-4 p-0" asChild>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer">
                View Key Rotation Runbook →
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
