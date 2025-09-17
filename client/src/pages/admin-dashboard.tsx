import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { useAdmin } from "@/hooks/use-admin";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  BarChart3, 
  LogOut, 
  Search, 
  Filter,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  MapPin,
  Calendar,
  Hash,
  Users,
  Home
} from "lucide-react";
import { format } from "date-fns";
import { useLocation } from "wouter";

interface ComplaintData {
  id: string;
  complaintId: string;
  title: string;
  description: string;
  category: string;
  address: string;
  status: string;
  createdAt: string;
  imageUrl?: string;
  videoUrl?: string;
}

export default function AdminDashboard() {
  const { t } = useLanguage();
  const { user, logout } = useAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: complaints, isLoading } = useQuery<{ complaints: ComplaintData[] }>({
    queryKey: ["/api/complaints", filterStatus, filterCategory],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStatus) params.append("status", filterStatus);
      if (filterCategory) params.append("category", filterCategory);
      
      const response = await apiRequest("GET", `/api/complaints?${params.toString()}`);
      return response.json();
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ complaintId, status }: { complaintId: string; status: string }) => {
      await apiRequest("PUT", `/api/complaints/${complaintId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/complaints"] });
      toast({
        title: "Status Updated",
        description: "Complaint status has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    },
  });

  const handleLogout = async () => {
    try {
      await logout();
      setLocation("/admin/login");
    } catch (error) {
      toast({
        title: "Logout Failed",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'reported':
        return 'bg-orange-100 text-orange-800';
      case 'verified':
        return 'bg-blue-100 text-blue-800';
      case 'assigned':
        return 'bg-yellow-100 text-yellow-800';
      case 'resolved':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'reported':
        return <AlertCircle className="h-4 w-4" />;
      case 'verified':
        return <Eye className="h-4 w-4" />;
      case 'assigned':
        return <Clock className="h-4 w-4" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const filteredComplaints = complaints?.complaints?.filter((complaint: ComplaintData) =>
    complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    complaint.complaintId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    complaint.address.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const stats = {
    total: complaints?.complaints?.length || 0,
    reported: complaints?.complaints?.filter((c: ComplaintData) => c.status === "Reported").length || 0,
    verified: complaints?.complaints?.filter((c: ComplaintData) => c.status === "Verified").length || 0,
    assigned: complaints?.complaints?.filter((c: ComplaintData) => c.status === "Assigned").length || 0,
    resolved: complaints?.complaints?.filter((c: ComplaintData) => c.status === "Resolved").length || 0,
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <BarChart3 className="text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  SETU - {t("प्रशासन डैशबोर्ड")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {t("स्वागत है")}, {user?.name || user?.username}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => setLocation("/")}
                variant="outline"
                className="flex items-center space-x-2"
                data-testid="button-main-website"
              >
                <Home className="h-4 w-4" />
                <span>{t("मुख्य वेबसाइट पर जाएं")}</span>
              </Button>
              
              <Button
                onClick={() => setLocation("/admin/staff")}
                variant="outline"
                className="flex items-center space-x-2"
                data-testid="button-staff-management"
              >
                <Users className="h-4 w-4" />
                <span>{t("स्टाफ प्रबंधन")}</span>
              </Button>
              
              <Button
                onClick={handleLogout}
                variant="outline"
                className="flex items-center space-x-2"
                data-testid="button-logout"
              >
                <LogOut className="h-4 w-4" />
                <span>{t("लॉगआउट")}</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          <Card className="text-center" data-testid="card-stat-total">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl font-bold text-primary">
                {stats.total}
              </CardTitle>
              <CardDescription>{t("कुल शिकायतें")}</CardDescription>
            </CardHeader>
          </Card>
          <Card className="text-center" data-testid="card-stat-reported">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl font-bold text-orange-600">
                {stats.reported}
              </CardTitle>
              <CardDescription>{t("रिपोर्ट की गई")}</CardDescription>
            </CardHeader>
          </Card>
          <Card className="text-center" data-testid="card-stat-verified">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl font-bold text-blue-600">
                {stats.verified}
              </CardTitle>
              <CardDescription>{t("सत्यापित")}</CardDescription>
            </CardHeader>
          </Card>
          <Card className="text-center" data-testid="card-stat-assigned">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl font-bold text-yellow-600">
                {stats.assigned}
              </CardTitle>
              <CardDescription>{t("सौंपी गई")}</CardDescription>
            </CardHeader>
          </Card>
          <Card className="text-center" data-testid="card-stat-resolved">
            <CardHeader className="pb-2">
              <CardTitle className="text-2xl font-bold text-green-600">
                {stats.resolved}
              </CardTitle>
              <CardDescription>{t("हल की गई")}</CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Filter className="h-5 w-5" />
              <span>{t("फ़िल्टर और खोज")}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder={t("शिकायत आईडी, शीर्षक या पता खोजें")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search"
                  />
                </div>
              </div>
              <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value === "all" ? "" : value)}>
                <SelectTrigger className="w-full md:w-48" data-testid="select-status-filter">
                  <SelectValue placeholder={t("स्थिति के अनुसार फ़िल्टर करें")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("सभी स्थितियां")}</SelectItem>
                  <SelectItem value="Reported">{t("रिपोर्ट की गई")}</SelectItem>
                  <SelectItem value="Verified">{t("सत्यापित")}</SelectItem>
                  <SelectItem value="Assigned">{t("सौंपी गई")}</SelectItem>
                  <SelectItem value="Resolved">{t("हल की गई")}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterCategory} onValueChange={(value) => setFilterCategory(value === "all" ? "" : value)}>
                <SelectTrigger className="w-full md:w-48" data-testid="select-category-filter">
                  <SelectValue placeholder={t("श्रेणी के अनुसार फ़िल्टर करें")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("सभी श्रेणियां")}</SelectItem>
                  <SelectItem value="pothole">{t("गड्ढा")}</SelectItem>
                  <SelectItem value="waterlogging">{t("जल भराव")}</SelectItem>
                  <SelectItem value="garbage">{t("कचरा")}</SelectItem>
                  <SelectItem value="lighting">{t("स्ट्रीट लाइटिंग")}</SelectItem>
                  <SelectItem value="other">{t("अन्य")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Complaints List */}
        <Card>
          <CardHeader>
            <CardTitle>{t("शिकायतों की सूची")}</CardTitle>
            <CardDescription>
              {filteredComplaints.length} {t("में से")} {stats.total} {t("शिकायतें दिखाई जा रही हैं")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-muted-foreground">{t("लोड हो रहा है...")}</p>
              </div>
            ) : filteredComplaints.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">{t("कोई शिकायत नहीं मिली")}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredComplaints.map((complaint: ComplaintData) => (
                  <Card key={complaint.id} className="hover:shadow-md transition-shadow" data-testid={`complaint-card-${complaint.complaintId}`}>
                    <CardContent className="p-6">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <Badge className={`${getStatusColor(complaint.status)} flex items-center space-x-1`}>
                              {getStatusIcon(complaint.status)}
                              <span>{complaint.status}</span>
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              #{complaint.complaintId}
                            </span>
                          </div>
                          
                          <h3 className="font-semibold text-lg mb-2" data-testid={`complaint-title-${complaint.complaintId}`}>
                            {complaint.title}
                          </h3>
                          
                          <p className="text-muted-foreground mb-3 line-clamp-2">
                            {complaint.description}
                          </p>
                          
                          <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center space-x-1">
                              <MapPin className="h-4 w-4" />
                              <span>{complaint.address}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-4 w-4" />
                              <span>{format(new Date(complaint.createdAt), 'dd MMM yyyy, h:mm a')}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Hash className="h-4 w-4" />
                              <span>{complaint.category}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col md:flex-row gap-2">
                          <Select
                            value={complaint.status}
                            onValueChange={(status) => 
                              updateStatusMutation.mutate({ 
                                complaintId: complaint.complaintId, 
                                status 
                              })
                            }
                            disabled={updateStatusMutation.isPending}
                          >
                            <SelectTrigger className="w-40" data-testid={`select-status-${complaint.complaintId}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Reported">{t("रिपोर्ट की गई")}</SelectItem>
                              <SelectItem value="Verified">{t("सत्यापित")}</SelectItem>
                              <SelectItem value="Assigned">{t("सौंपी गई")}</SelectItem>
                              <SelectItem value="Resolved">{t("हल की गई")}</SelectItem>
                            </SelectContent>
                          </Select>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setLocation(`/track?id=${complaint.complaintId}`)}
                            data-testid={`button-view-${complaint.complaintId}`}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            {t("देखें")}
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}