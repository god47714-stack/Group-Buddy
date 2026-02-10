import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useActivityLogs } from "@/hooks/useBotData";
import { Search, Shield, Clock } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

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

const actionTypes = [
  { value: "all", label: "All Actions" },
  { value: "link_deleted", label: "Link Deleted" },
  { value: "content_filtered", label: "Content Filtered" },
  { value: "user_muted", label: "User Muted" },
  { value: "user_unmuted", label: "User Unmuted" },
  { value: "user_banned", label: "User Banned" },
  { value: "user_unbanned", label: "User Unbanned" },
  { value: "messages_cleaned", label: "Messages Cleaned" },
  { value: "user_warned", label: "User Warned" },
  { value: "warn_reset", label: "Warn Reset" },
];

const ActivityLog = () => {
  const [actionType, setActionType] = useState("all");
  const [search, setSearch] = useState("");
  const { data: logs, isLoading } = useActivityLogs({ actionType, search });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Activity Log</h1>
          <p className="text-sm text-muted-foreground mt-0.5">All moderation actions with timestamps</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by username or details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 h-9 text-sm"
            />
          </div>
          <Select value={actionType} onValueChange={setActionType}>
            <SelectTrigger className="w-48 h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {actionTypes.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Log list */}
        <Card className="shadow-card border-border/50">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-12 text-center text-muted-foreground text-sm">Loading...</div>
            ) : !logs?.length ? (
              <div className="text-center py-16 text-muted-foreground">
                <Shield className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p className="text-sm">No activity logs found.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {logs.map((log) => {
                  const info = actionLabels[log.action_type] || { label: log.action_type, color: "", icon: "📋" };
                  return (
                    <div key={log.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/30 transition-colors">
                      <span className="text-sm shrink-0">{info.icon}</span>
                      <Badge variant="outline" className={`text-[10px] shrink-0 font-medium ${info.color}`}>
                        {info.label}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground/80 truncate">{log.details || "—"}</p>
                        {log.username && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">@{log.username}</p>
                        )}
                      </div>
                      <div className="text-right shrink-0 flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="h-3 w-3 opacity-40" />
                        <div>
                          <p className="text-[10px]">{format(new Date(log.created_at), "MMM d, HH:mm")}</p>
                          <p className="text-[9px] opacity-60">{formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}</p>
                        </div>
                      </div>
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

export default ActivityLog;
