import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useBotSettings } from "@/hooks/useBotData";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Save, Plus, X, Shield, Link2, MessageSquare, Filter } from "lucide-react";
import { WarnSettingsCard } from "@/components/settings/WarnSettingsCard";
import { WelcomeSettingsCard } from "@/components/settings/WelcomeSettingsCard";

const BotSettings = () => {
  const { data: settings, refetch } = useBotSettings();
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);

  const [linkDeletion, setLinkDeletion] = useState(true);
  const [contentFilter, setContentFilter] = useState(true);
  const [linkWarning, setLinkWarning] = useState("");
  const [contentWarning, setContentWarning] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [newKeyword, setNewKeyword] = useState("");
  const [linkWhitelist, setLinkWhitelist] = useState<string[]>([]);
  const [newWhitelistDomain, setNewWhitelistDomain] = useState("");
  const [warnLimit, setWarnLimit] = useState(3);
  const [warnAction, setWarnAction] = useState("ban");
  const [antiSpamEnabled, setAntiSpamEnabled] = useState(false);
  const [floodLimit, setFloodLimit] = useState(5);
  const [floodTimeWindow, setFloodTimeWindow] = useState(5);
  const [capsLockLimit, setCapsLockLimit] = useState(70);
  const [forwardBlocking, setForwardBlocking] = useState(false);
  const [welcomeEnabled, setWelcomeEnabled] = useState(false);
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [goodbyeMessage, setGoodbyeMessage] = useState("");

  const currentSettings = settings?.find((s) => s.id === selectedGroup);

  useEffect(() => {
    if (settings?.length && !selectedGroup) setSelectedGroup(settings[0].id);
  }, [settings, selectedGroup]);

  useEffect(() => {
    if (currentSettings) {
      setLinkDeletion(currentSettings.link_deletion_enabled);
      setContentFilter(currentSettings.content_filter_enabled);
      setLinkWarning(currentSettings.link_warning_message);
      setContentWarning(currentSettings.content_warning_message);
      setKeywords(currentSettings.blocked_keywords || []);
      const cs = currentSettings as Record<string, unknown>;
      setWarnLimit((cs.warn_limit as number) ?? 3);
      setWarnAction((cs.warn_action as string) ?? "ban");
      setAntiSpamEnabled((cs.anti_spam_enabled as boolean) ?? false);
      setFloodLimit((cs.flood_limit as number) ?? 5);
      setFloodTimeWindow((cs.flood_time_window as number) ?? 5);
      setCapsLockLimit((cs.caps_lock_limit as number) ?? 70);
      setForwardBlocking((cs.forward_blocking as boolean) ?? false);
      setWelcomeEnabled((cs.welcome_enabled as boolean) ?? false);
      setWelcomeMessage((cs.welcome_message as string) ?? "");
      setGoodbyeMessage((cs.goodbye_message as string) ?? "");
      setLinkWhitelist((cs.link_whitelist as string[]) ?? []);
    }
  }, [currentSettings]);

  const handleSave = async () => {
    if (!selectedGroup) return;
    const { error } = await supabase
      .from("bot_settings")
      .update({
        link_deletion_enabled: linkDeletion,
        content_filter_enabled: contentFilter,
        link_warning_message: linkWarning,
        content_warning_message: contentWarning,
        blocked_keywords: keywords,
        warn_limit: warnLimit,
        warn_action: warnAction,
        anti_spam_enabled: antiSpamEnabled,
        flood_limit: floodLimit,
        flood_time_window: floodTimeWindow,
        caps_lock_limit: capsLockLimit,
        forward_blocking: forwardBlocking,
        welcome_enabled: welcomeEnabled,
        welcome_message: welcomeMessage,
        goodbye_message: goodbyeMessage,
        link_whitelist: linkWhitelist,
      } as Record<string, unknown>)
      .eq("id", selectedGroup);

    if (error) toast.error("Failed to save settings");
    else { toast.success("Settings saved!"); refetch(); }
  };

  const addKeyword = () => { const kw = newKeyword.trim().toLowerCase(); if (kw && !keywords.includes(kw)) { setKeywords([...keywords, kw]); setNewKeyword(""); } };
  const removeKeyword = (kw: string) => setKeywords(keywords.filter((k) => k !== kw));
  const addWhitelistDomain = () => { const d = newWhitelistDomain.trim().toLowerCase(); if (d && !linkWhitelist.includes(d)) { setLinkWhitelist([...linkWhitelist, d]); setNewWhitelistDomain(""); } };
  const removeWhitelistDomain = (d: string) => setLinkWhitelist(linkWhitelist.filter((x) => x !== d));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Configure moderation rules for your groups</p>
        </div>

        {!settings?.length ? (
          <Card className="shadow-card border-border/50">
            <CardContent className="py-16 text-center text-muted-foreground">
              <Shield className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p className="text-sm">No groups configured yet. Add the bot to a Telegram group first.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {settings.length > 1 && (
              <div className="flex gap-2 flex-wrap">
                {settings.map((s) => (
                  <Button
                    key={s.id}
                    variant={selectedGroup === s.id ? "default" : "outline"}
                    size="sm"
                    className={selectedGroup === s.id ? "gradient-primary border-0 text-primary-foreground" : ""}
                    onClick={() => setSelectedGroup(s.id)}
                  >
                    {s.chat_title || `Group ${s.chat_id}`}
                  </Button>
                ))}
              </div>
            )}

            <div className="grid gap-5">
              {/* Auto-moderation */}
              <Card className="shadow-card border-border/50">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Auto-Moderation</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Enable or disable automatic moderation features</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium">Link Deletion</Label>
                      <p className="text-xs text-muted-foreground">Auto-delete messages containing links</p>
                    </div>
                    <Switch checked={linkDeletion} onCheckedChange={setLinkDeletion} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium">Content Filter</Label>
                      <p className="text-xs text-muted-foreground">Auto-delete inappropriate content</p>
                    </div>
                    <Switch checked={contentFilter} onCheckedChange={setContentFilter} />
                  </div>
                </CardContent>
              </Card>

              <WarnSettingsCard
                warnLimit={warnLimit} setWarnLimit={setWarnLimit}
                warnAction={warnAction} setWarnAction={setWarnAction}
                antiSpamEnabled={antiSpamEnabled} setAntiSpamEnabled={setAntiSpamEnabled}
                floodLimit={floodLimit} setFloodLimit={setFloodLimit}
                floodTimeWindow={floodTimeWindow} setFloodTimeWindow={setFloodTimeWindow}
                capsLockLimit={capsLockLimit} setCapsLockLimit={setCapsLockLimit}
                forwardBlocking={forwardBlocking} setForwardBlocking={setForwardBlocking}
              />

              <WelcomeSettingsCard
                welcomeEnabled={welcomeEnabled} setWelcomeEnabled={setWelcomeEnabled}
                welcomeMessage={welcomeMessage} setWelcomeMessage={setWelcomeMessage}
                goodbyeMessage={goodbyeMessage} setGoodbyeMessage={setGoodbyeMessage}
              />

              {/* Notification Messages */}
              <Card className="shadow-card border-border/50">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Notification Messages</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Customize messages shown when content is deleted</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Link Warning Message</Label>
                    <Textarea value={linkWarning} onChange={(e) => setLinkWarning(e.target.value)} rows={2} className="text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Content Filter Warning</Label>
                    <Textarea value={contentWarning} onChange={(e) => setContentWarning(e.target.value)} rows={2} className="text-sm" />
                  </div>
                </CardContent>
              </Card>

              {/* Link whitelist */}
              <Card className="shadow-card border-border/50">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Link Whitelist</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Domains that bypass the link filter</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2">
                    <Input placeholder="Add domain..." value={newWhitelistDomain} onChange={(e) => setNewWhitelistDomain(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addWhitelistDomain()} className="h-9 text-sm" />
                    <Button onClick={addWhitelistDomain} size="icon" variant="outline" className="h-9 w-9 shrink-0">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {linkWhitelist.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {linkWhitelist.map((d) => (
                        <Badge key={d} variant="secondary" className="gap-1 pr-1 text-xs">
                          {d}
                          <button onClick={() => removeWhitelistDomain(d)} className="ml-0.5 rounded-full hover:bg-foreground/10 p-0.5"><X className="h-2.5 w-2.5" /></button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Blocked keywords */}
              <Card className="shadow-card border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Blocked Keywords</CardTitle>
                  <CardDescription className="text-xs">Messages containing these words will be auto-deleted</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2">
                    <Input placeholder="Add keyword..." value={newKeyword} onChange={(e) => setNewKeyword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addKeyword()} className="h-9 text-sm" />
                    <Button onClick={addKeyword} size="icon" variant="outline" className="h-9 w-9 shrink-0">
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {keywords.map((kw) => (
                        <Badge key={kw} variant="secondary" className="gap-1 pr-1 text-xs">
                          {kw}
                          <button onClick={() => removeKeyword(kw)} className="ml-0.5 rounded-full hover:bg-foreground/10 p-0.5"><X className="h-2.5 w-2.5" /></button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Save */}
              <div className="flex justify-end pb-4">
                <Button onClick={handleSave} className="gap-2 gradient-primary border-0 text-primary-foreground px-6">
                  <Save className="h-4 w-4" />
                  Save Settings
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default BotSettings;
