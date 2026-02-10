import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useDashboardStats, useActivityLogs } from "@/hooks/useBotData";
import { Trash2, ShieldBan, Users, Activity, Shield, MessageCircle, Zap } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const actionLabels: Record<string, { label: string; color: string; icon: string }> = {
  link_deleted: { label: "Link Deleted", color: "bg-warning/10 text-warning border-warning/20", icon: "🔗" },
  content_filtered: { label: "Content Filtered", color: "bg-destructive/10 text-destructive border-destructive/20", icon: "🚫" },
  user_muted: { label: "User Muted", color: "bg-muted-foreground/10 text-muted-foreground border-muted-foreground/20", icon: "🔇" },
  user_unmuted: { label: "User Unmuted", color: "bg-success/10 text-success border-success/20", icon: "🔊" },
  user_banned: { label: "User Banned", color: "bg-destructive/10 text-destructive border-destructive/20", icon: "⛔" },
  user_unbanned: { label: "User Unbanned", color: "bg-success/10 text-success border-success/20", icon: "✅" },
  messages_cleaned: { label: "Cleaned", color: "bg-primary/10 text-primary border-primary/20", icon: "🧹" },
  mention_all: { label: "Mention All", color: "bg-primary/10 text-primary border-primary/20", icon: "📢" },
  mention_admins: { label: "Admins", color: "bg-primary/10 text-primary border-primary/20", icon: "👮" },
  user_warned: { label: "Warned", color: "bg-warning/10 text-warning border-warning/20", icon: "⚠️" },
  warn_reset: { label: "Warn Reset", color: "bg-success/10 text-success border-success/20", icon: "🔄" },
};

const Index = () => {
  const { data: stats } = useDashboardStats();
  const { data: recentLogs } = useActivityLogs();

  const hasGroups = (stats?.activeGroups ?? 0) > 0;

  const statCards = [
    { title: "Deleted Today", value: stats?.deletedToday ?? 0, icon: Trash2, gradient: "from-warning/20 to-warning/5", iconColor: "text-warning" },
    { title: "Banned Today", value: stats?.bannedToday ?? 0, icon: ShieldBan, gradient: "from-destructive/20 to-destructive/5", iconColor: "text-destructive" },
    { title: "Active Groups", value: stats?.activeGroups ?? 0, icon: Users, gradient: "from-primary/20 to-primary/5", iconColor: "text-primary" },
    { title: "Actions Today", value: stats?.totalActionsToday ?? 0, icon: Activity, gradient: "from-accent/20 to-accent/5", iconColor: "text-accent" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Monitor your group moderation activity</p>
          </div>
          <Badge variant="outline" className="gap-2 px-3 py-1.5 border-success/30 bg-success/5 text-success text-xs font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            Online
          </Badge>
        </div>

        {/* Onboarding card */}
        {!hasGroups && (
          <Card className="border-primary/15 bg-gradient-to-br from-primary/5 via-card to-card shadow-elevated overflow-hidden relative">
            <div className="absolute top-0 right-0 w-40 h-40 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
            <CardContent className="p-8">
              <div className="flex flex-col items-center text-center max-w-md mx-auto space-y-5">
                <div className="h-14 w-14 rounded-2xl gradient-primary flex items-center justify-center shadow-elevated">
                  <Shield className="h-7 w-7 text-primary-foreground" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Setup Your Bot</h2>
                  <p className="text-sm text-muted-foreground mt-1">Get started in 4 simple steps</p>
                </div>
                <div className="w-full space-y-2.5 text-left">
                  {[
                    { step: "1", title: "Find the bot", desc: "Search for your bot by its username in Telegram" },
                    { step: "2", title: "Add to group", desc: "Open group info → Add Members → search for the bot" },
                    { step: "3", title: "Make bot Admin", desc: "Grant permissions: Delete Messages, Ban Users, Pin Messages" },
                    { step: "4", title: "Disable Group Privacy", desc: "@BotFather → /mybots → Bot Settings → Group Privacy → Turn OFF" },
                  ].map((item) => (
                    <div key={item.step} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted/80 transition-colors">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full gradient-primary text-primary-foreground text-xs font-bold">{item.step}</span>
                      <div>
                        <p className="font-medium text-xs">{item.title}</p>
                        <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>DM the bot and type <code className="bg-muted px-1.5 py-0.5 rounded text-[10px] font-mono">/start</code> to manage groups</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {statCards.map((s) => (
            <Card key={s.title} className="shadow-card hover:shadow-elevated transition-shadow border-border/50">
              <CardContent className="p-4 lg:p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{s.title}</p>
                    <p className="text-2xl lg:text-3xl font-bold mt-1.5 tracking-tight">{s.value}</p>
                  </div>
                  <div className={`h-9 w-9 lg:h-10 lg:w-10 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center ${s.iconColor}`}>
                    <s.icon className="h-4 w-4 lg:h-5 lg:w-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Recent activity */}
        <Card className="shadow-card border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
              </div>
              {recentLogs?.length ? (
                <span className="text-[11px] text-muted-foreground">{recentLogs.length} events</span>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {!recentLogs?.length ? (
              <div className="text-center py-12 text-muted-foreground">
                <Shield className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p className="text-sm">{hasGroups ? "No recent activity." : "Activity will appear here once the bot is active."}</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {recentLogs.slice(0, 10).map((log) => {
                  const info = actionLabels[log.action_type] || { label: log.action_type, color: "", icon: "📋" };
                  return (
                    <div key={log.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors group">
                      <span className="text-sm shrink-0">{info.icon}</span>
                      <Badge variant="outline" className={`text-[10px] shrink-0 font-medium ${info.color}`}>
                        {info.label}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs truncate text-foreground/80">{log.details || "—"}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground shrink-0 opacity-60 group-hover:opacity-100 transition-opacity">
                        {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Index;
