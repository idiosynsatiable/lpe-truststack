import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { Copy, Download, Shield } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

export default function Licenses() {
  const { user, isAuthenticated, loading } = useAuth();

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

  const sampleLicense = {
    v: 1,
    org_id: "demo-org",
    plan: "free",
    seats: 1,
    features: {
      paasn: false,
      audit_engine: false,
      risk_engine: false,
      retention_days: 7
    },
    issued_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };

  const handleDownload = () => {
    const blob = new Blob([JSON.stringify(sampleLicense, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `license-${sampleLicense.org_id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("License downloaded successfully");
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(sampleLicense, null, 2));
    toast.success("License copied to clipboard");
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
        <h1 className="text-3xl font-bold mb-2">License Management</h1>
        <p className="text-muted-foreground mb-8">
          Download your signed license token to authenticate with LPE services
        </p>

        {/* License Details */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Current License</CardTitle>
            <CardDescription>Your active license token details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Organization ID</span>
                  <p className="text-sm font-mono">{sampleLicense.org_id}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Plan</span>
                  <p className="text-sm capitalize">{sampleLicense.plan}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Seats</span>
                  <p className="text-sm">{sampleLicense.seats}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-muted-foreground">Retention</span>
                  <p className="text-sm">{sampleLicense.features.retention_days} days</p>
                </div>
              </div>

              <div>
                <span className="text-sm font-medium text-muted-foreground">Expires</span>
                <p className="text-sm">{new Date(sampleLicense.expires_at).toLocaleDateString()}</p>
              </div>

              <div>
                <span className="text-sm font-medium text-muted-foreground">Enabled Features</span>
                <div className="flex gap-2 mt-2">
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">LPE Core</span>
                  {sampleLicense.features.paasn && (
                    <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">PaaSN</span>
                  )}
                  {sampleLicense.features.audit_engine && (
                    <span className="text-xs px-2 py-1 bg-purple-100 text-purple-800 rounded">Audit Engine</span>
                  )}
                  {sampleLicense.features.risk_engine && (
                    <span className="text-xs px-2 py-1 bg-orange-100 text-orange-800 rounded">Risk Engine</span>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t">
                <Button onClick={handleDownload} className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Download License
                </Button>
                <Button onClick={handleCopy} variant="outline">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Usage Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>How to Use Your License</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="font-semibold">1.</span>
                <span>Download the license token JSON file</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">2.</span>
                <span>Place it in your PaaSN service configuration directory</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">3.</span>
                <span>Set the <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">LICENSE_TOKEN_PATH</code> environment variable</span>
              </li>
              <li className="flex gap-3">
                <span className="font-semibold">4.</span>
                <span>Restart your PaaSN service to load the new license</span>
              </li>
            </ol>
            <div className="mt-4 p-4 bg-slate-100 dark:bg-slate-800 rounded font-mono text-xs">
              export LICENSE_TOKEN_PATH=/path/to/license-{sampleLicense.org_id}.json
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
