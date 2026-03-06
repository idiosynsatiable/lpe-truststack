import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { CheckCircle2, Github, Lock, Shield, TrendingUp } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-950 dark:to-slate-900">
      {/* Navigation */}
      <nav className="border-b bg-white/50 dark:bg-slate-950/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold">LPE-TrustStack</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="sm">
                <Github className="h-4 w-4 mr-2" />
                GitHub
              </Button>
            </a>
            {isAuthenticated ? (
              <Link href="/portal">
                <Button>Portal</Button>
              </Link>
            ) : (
              <a href={getLoginUrl()}>
                <Button>Sign In</Button>
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Production-Ready Digital Provenance
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Local-first, tamper-evident provenance engine with SOC2 compliance automation, insurance-grade risk scoring, and Stripe billing integration
          </p>
          <div className="flex gap-4 justify-center">
            {isAuthenticated ? (
              <Link href="/portal">
                <Button size="lg">Go to Portal</Button>
              </Link>
            ) : (
              <a href={getLoginUrl()}>
                <Button size="lg">Get Started</Button>
              </a>
            )}
            <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer">
              <Button size="lg" variant="outline">
                <Github className="h-5 w-5 mr-2" />
                View on GitHub
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Key Features</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader>
              <Lock className="h-10 w-10 text-blue-600 mb-2" />
              <CardTitle>Local-First</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Offline verification with BLAKE3 hash chains. No network required for trust.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Shield className="h-10 w-10 text-green-600 mb-2" />
              <CardTitle>SOC2 Ready</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Automatic evidence mapping to CC1-CC9. Generate audit packs in seconds.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <TrendingUp className="h-10 w-10 text-purple-600 mb-2" />
              <CardTitle>Risk Scoring</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Insurance-grade 0-100 risk scores with A-F grades for cyber insurance.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CheckCircle2 className="h-10 w-10 text-orange-600 mb-2" />
              <CardTitle>Policy Gates</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Enforce organizational rules before accepting provenance data.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Pricing</h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Free</CardTitle>
              <CardDescription>For individuals and small teams</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">$0</div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Local provenance engine
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  7 days retention
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Basic verification
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-blue-600 border-2">
            <CardHeader>
              <CardTitle>Pro</CardTitle>
              <CardDescription>For growing teams</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">$49<span className="text-sm font-normal">/seat/mo</span></div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Everything in Free
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  PaaSN policy gates
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  90 days retention
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Email support
                </li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Enterprise</CardTitle>
              <CardDescription>For large organizations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-4">Custom</div>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Everything in Pro
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Audit + Risk engines
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  365 days retention
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  Priority support
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-blue-600" />
              <span className="font-semibold">LPE-TrustStack</span>
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                Documentation
              </a>
              <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                GitHub
              </a>
              <a href="https://github.com/idiosynsatiable/lpe-truststack" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                Support
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
