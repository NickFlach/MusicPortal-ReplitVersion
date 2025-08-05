import { Layout } from "@/components/Layout";
import { UnifiedStorage } from "@/components/UnifiedStorage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Cloud, HardDrive, Shield, Zap } from "lucide-react";

export default function Storage() {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">Music Storage</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload and manage your music files using both IPFS and Replit Object Storage. 
            Choose the storage solution that works best for your needs.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cloud className="h-5 w-5 text-blue-500" />
                Replit Object Storage
              </CardTitle>
              <CardDescription>
                Personal, secure storage for each user
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-500" />
                <span className="text-sm">Private buckets per user</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" />
                <span className="text-sm">Fast access and downloads</span>
              </div>
              <Badge variant="secondary">Recommended</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HardDrive className="h-5 w-5 text-green-500" />
                IPFS
              </CardTitle>
              <CardDescription>
                Decentralized and distributed storage
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-500" />
                <span className="text-sm">Decentralized network</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-blue-500" />
                <span className="text-sm">Content-addressed storage</span>
              </div>
              <Badge variant="outline">Legacy</Badge>
            </CardContent>
          </Card>
        </div>

        <UnifiedStorage />
      </div>
    </Layout>
  );
}