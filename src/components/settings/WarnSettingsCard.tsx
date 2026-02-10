import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Zap } from "lucide-react";

interface WarnSettingsCardProps {
  warnLimit: number;
  setWarnLimit: (v: number) => void;
  warnAction: string;
  setWarnAction: (v: string) => void;
  antiSpamEnabled: boolean;
  setAntiSpamEnabled: (v: boolean) => void;
  floodLimit: number;
  setFloodLimit: (v: number) => void;
  floodTimeWindow: number;
  setFloodTimeWindow: (v: number) => void;
  capsLockLimit: number;
  setCapsLockLimit: (v: number) => void;
  forwardBlocking: boolean;
  setForwardBlocking: (v: boolean) => void;
}

export const WarnSettingsCard = ({
  warnLimit, setWarnLimit,
  warnAction, setWarnAction,
  antiSpamEnabled, setAntiSpamEnabled,
  floodLimit, setFloodLimit,
  floodTimeWindow, setFloodTimeWindow,
  capsLockLimit, setCapsLockLimit,
  forwardBlocking, setForwardBlocking,
}: WarnSettingsCardProps) => {
  return (
    <>
      <Card className="shadow-card border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <CardTitle className="text-base">Warning System</CardTitle>
          </div>
          <CardDescription className="text-xs">Configure auto-warn limits and punishment</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">Warn Limit</Label>
              <Input type="number" min={1} max={10} value={warnLimit} onChange={(e) => setWarnLimit(parseInt(e.target.value) || 3)} className="h-9 text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Action after limit</Label>
              <Select value={warnAction} onValueChange={setWarnAction}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ban">Ban</SelectItem>
                  <SelectItem value="mute">Mute</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-card border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-accent" />
            <CardTitle className="text-base">Anti-Spam & Flood Control</CardTitle>
          </div>
          <CardDescription className="text-xs">Protect your group from spam and flooding</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Anti-Spam / Flood Control</Label>
              <p className="text-xs text-muted-foreground">Auto-mute users who send too many messages</p>
            </div>
            <Switch checked={antiSpamEnabled} onCheckedChange={setAntiSpamEnabled} />
          </div>
          {antiSpamEnabled && (
            <div className="grid grid-cols-3 gap-3 pl-3 border-l-2 border-primary/20">
              <div className="space-y-1.5">
                <Label className="text-[11px]">Max messages</Label>
                <Input type="number" min={3} max={20} value={floodLimit} onChange={(e) => setFloodLimit(parseInt(e.target.value) || 5)} className="h-8 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">In seconds</Label>
                <Input type="number" min={3} max={30} value={floodTimeWindow} onChange={(e) => setFloodTimeWindow(parseInt(e.target.value) || 5)} className="h-8 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[11px]">Caps limit (%)</Label>
                <Input type="number" min={50} max={100} value={capsLockLimit} onChange={(e) => setCapsLockLimit(parseInt(e.target.value) || 70)} className="h-8 text-sm" />
              </div>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div>
              <Label className="text-sm font-medium">Block Forwarded Messages</Label>
              <p className="text-xs text-muted-foreground">Auto-delete forwarded messages from non-admins</p>
            </div>
            <Switch checked={forwardBlocking} onCheckedChange={setForwardBlocking} />
          </div>
        </CardContent>
      </Card>
    </>
  );
};
