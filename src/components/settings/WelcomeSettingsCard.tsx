import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { UserPlus } from "lucide-react";

interface WelcomeSettingsCardProps {
  welcomeEnabled: boolean;
  setWelcomeEnabled: (v: boolean) => void;
  welcomeMessage: string;
  setWelcomeMessage: (v: string) => void;
  goodbyeMessage: string;
  setGoodbyeMessage: (v: string) => void;
}

export const WelcomeSettingsCard = ({
  welcomeEnabled, setWelcomeEnabled,
  welcomeMessage, setWelcomeMessage,
  goodbyeMessage, setGoodbyeMessage,
}: WelcomeSettingsCardProps) => {
  return (
    <Card className="shadow-card border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-success" />
          <CardTitle className="text-base">Welcome & Goodbye</CardTitle>
        </div>
        <CardDescription className="text-xs">
          Placeholders: <code className="bg-muted px-1 rounded text-[10px]">{"{name}"}</code> <code className="bg-muted px-1 rounded text-[10px]">{"{username}"}</code> <code className="bg-muted px-1 rounded text-[10px]">{"{group}"}</code>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label className="text-sm font-medium">Enable Welcome Messages</Label>
            <p className="text-xs text-muted-foreground">Send a message when new members join</p>
          </div>
          <Switch checked={welcomeEnabled} onCheckedChange={setWelcomeEnabled} />
        </div>
        {welcomeEnabled && (
          <div className="space-y-3 pl-3 border-l-2 border-success/20">
            <div className="space-y-1.5">
              <Label className="text-xs">Welcome Message</Label>
              <Textarea value={welcomeMessage} onChange={(e) => setWelcomeMessage(e.target.value)} placeholder="👋 Welcome {name} to {group}!" rows={3} className="text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Goodbye Message (leave empty to disable)</Label>
              <Textarea value={goodbyeMessage} onChange={(e) => setGoodbyeMessage(e.target.value)} placeholder="👋 {name} has left the group." rows={2} className="text-sm" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
