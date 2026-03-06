import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { CheckCircle2, Download, Key, Shield, BarChart3 } from "lucide-react";
import { Link, Redirect } from "wouter";

export default function Portal() {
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

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Navigation */}
      <nav className="border-b bg-white dark:bg-slate-900">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="font-bold">LPE-TrustStack</span>
            </div>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            <Button variant="outline" size="sm" onClick={() => window.location.href = "/"}>
              Logout
            </Button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Organization Portal</h1>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Link href="/licenses">
            <Card className="cursor-pointer hover:border-blue-600 transition-colors">
              <CardHeader>
                <Download className="h-8 w-8 text-blue-600 mb-2" />
                <CardTitle>Download License</CardTitle>
                <CardDescription>Get your signed license token</CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/keys">
            <Card className="cursor-pointer hover:border-purple-600 transition-colors">
              <CardHeader>
                <Key className="h-8 w-8 text-purple-600 mb-2" />
                <CardTitle>Manage Keys</CardTitle>
                <CardDescription>Rotate signing keys</CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer">
            <Card className="cursor-pointer hover:border-green-600 transition-colors">
              <CardHeader>
                <Shield className="h-8 w-8 text-green-600 mb-2" />
                <CardTitle>Documentation</CardTitle>
                <CardDescription>View guides and runbooks</CardDescription>
              </CardHeader>
            </Card>
          </a>
        </div>

        {/* Usage Metrics */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-semibold">Total Records</CardDescription>
              <CardTitle className="text-2xl">1,284</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-green-600 font-medium">+12% from last month</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-semibold">Verifications</CardDescription>
              <CardTitle className="text-2xl">8,492</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-green-600 font-medium">+5.2% from last month</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-semibold">Risk Score (Avg)</CardDescription>
              <CardTitle className="text-2xl text-blue-600">94/100</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground font-medium">Grade: A (Excellent)</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="text-xs uppercase font-semibold">Storage Used</CardDescription>
              <CardTitle className="text-2xl">254 MB</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground font-medium">0.2% of 128 GB limit</div>
            </CardContent>
          </Card>
        </div>

        {/* License Status */}
        <Card>
          <CardHeader>
            <CardTitle>License Status</CardTitle>
            <CardDescription>Your current subscription details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Plan</span>
                <span className="text-sm">Free</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Seats</span>
                <span className="text-sm">1</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Features</span>
                <div className="flex gap-2">
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">LPE Core</span>
                </div>
              </div>
              <div className="pt-4 border-t">
                <Button className="w-full">Upgrade to Pro</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Features Overview */}
        <div className="grid md:grid-cols-2 gap-6 mt-8">
          <Card>
            <CardHeader>
              <CardTitle>Available Features</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Local Provenance Engine
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="h-4 w-4 border rounded" />
                  PaaSN Policy Gates (Pro)
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="h-4 w-4 border rounded" />
                  Audit Engine (Enterprise)
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="h-4 w-4 border rounded" />
                  Risk Engine (Enterprise)
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Start</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="space-y-2 text-sm">
                <li>1. Download your license token</li>
                <li>2. Install the LPE CLI</li>
                <li>3. Initialize your database</li>
                <li>4. Create your first record</li>
              </ol>
              <Button variant="outline" className="w-full mt-4" asChild>
                <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer">
                  View Documentation
                </a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
