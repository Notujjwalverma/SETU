import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Calendar, Hash } from "lucide-react";
import { format } from "date-fns";

interface ComplaintDetails {
  complaint: {
    id: string;
    complaintId: string;
    title: string;
    description: string;
    category: string;
    address: string;
    latitude?: string;
    longitude?: string;
    status: string;
    createdAt: string;
    imageUrl?: string;
    videoUrl?: string;
  };
  statusHistory: Array<{
    id: string;
    status: string;
    description?: string;
    createdAt: string;
  }>;
}

export default function TrackComplaint() {
  const { t } = useLanguage();
  const [complaintId, setComplaintId] = useState("");
  const [searchComplaintId, setSearchComplaintId] = useState("");

  // Check URL parameters for pre-filled complaint ID
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (id) {
      setComplaintId(id);
      setSearchComplaintId(id);
    }
  }, []);

  const { data, isLoading, error } = useQuery<ComplaintDetails>({
    queryKey: ['/api/complaints', searchComplaintId],
    enabled: !!searchComplaintId,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (complaintId.trim()) {
      setSearchComplaintId(complaintId.trim());
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'reported':
        return 'status-reported';
      case 'verified':
        return 'status-verified';
      case 'assigned':
        return 'status-assigned';
      case 'resolved':
        return 'status-resolved';
      default:
        return 'status-reported';
    }
  };

  const getStatusDisplayName = (status: string) => {
    const statusMap: Record<string, string> = {
      'Reported': 'Reported',
      'Verified': 'Verified',
      'Assigned': 'Assigned',
      'Resolved': 'Resolved',
    };
    return t(statusMap[status] || status);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-foreground mb-4" data-testid="text-page-title">
          {t("अपनी शिकायत को ट्रैक करें")}
        </h1>
        <p className="text-xl text-muted-foreground" data-testid="text-page-subtitle">
          {t("वर्तमान स्थिति जांचने के लिए अपनी शिकायत आईडी दर्ज करें")}
        </p>
      </div>

      {/* Search Form */}
      <div className="bg-card rounded-xl shadow-lg p-8 mb-8">
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1">
            <Input
              type="text"
              value={complaintId}
              onChange={(e) => setComplaintId(e.target.value)}
              placeholder={t("शिकायत आईडी दर्ज करें (उदा. JH2024001234)")}
              className="w-full"
              data-testid="input-complaint-id"
            />
          </div>
          <Button 
            type="submit" 
            disabled={isLoading}
            data-testid="button-track"
          >
            <Search className="mr-2 h-4 w-4" />
            {t("ट्रैक करें")}
          </Button>
        </form>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-12" data-testid="loading-state">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading complaint details...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="text-center py-12" data-testid="error-state">
          <Search className="text-6xl text-muted-foreground mb-4 mx-auto" />
          <h3 className="text-xl font-semibold text-foreground mb-2">
            {t("कोई शिकायत नहीं मिली")}
          </h3>
          <p className="text-muted-foreground">
            {t("कृपया अपनी शिकायत आईडी जांचें और पुनः प्रयास करें")}
          </p>
        </div>
      )}

      {/* Complaint Details */}
      {data && (
        <div className="bg-card rounded-xl shadow-lg p-8" data-testid="complaint-details">
          {/* Complaint Header */}
          <div className="border-b border-border pb-6 mb-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4">
              <h2 className="text-2xl font-bold text-foreground" data-testid="text-complaint-title">
                {data.complaint.title}
              </h2>
              <div className="mt-2 md:mt-0" data-testid="complaint-status">
                <span className={`status-indicator ${getStatusColor(data.complaint.status)}`}></span>
                <span className="text-sm font-semibold text-foreground">
                  {getStatusDisplayName(data.complaint.status)}
                </span>
              </div>
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <div className="flex items-center space-x-2">
                <Hash className="h-4 w-4" />
                <span>{t("शिकायत आईडी:")}</span>
                <span className="font-mono" data-testid="text-complaint-id">
                  {data.complaint.complaintId}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4" />
                <span>{t("जमा किया गया:")}</span>
                <span data-testid="text-complaint-date">
                  {format(new Date(data.complaint.createdAt), 'dd MMM yyyy, h:mm a')}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span>{t("श्रेणी:")}</span>
                <span data-testid="text-complaint-category">
                  {data.complaint.category}
                </span>
              </div>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-foreground mb-6" data-testid="text-status-timeline">
              {t("स्थिति समयरेखा")}
            </h3>
            <div className="space-y-4">
              {data.statusHistory.map((status, index) => (
                <div 
                  key={status.id} 
                  className="flex items-start space-x-4"
                  data-testid={`status-item-${index}`}
                >
                  <div className={`w-4 h-4 rounded-full mt-1 ${getStatusColor(status.status).replace('status-', 'bg-')}`}></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-foreground" data-testid={`status-label-${index}`}>
                        {getStatusDisplayName(status.status)}
                      </span>
                      <span className="text-sm text-muted-foreground" data-testid={`status-date-${index}`}>
                        {format(new Date(status.createdAt), 'dd MMM yyyy, h:mm a')}
                      </span>
                    </div>
                    {status.description && (
                      <p className="text-sm text-muted-foreground mt-1" data-testid={`status-description-${index}`}>
                        {status.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Complaint Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4" data-testid="text-description-heading">
                {t("विवरण")}
              </h3>
              <p className="text-muted-foreground leading-relaxed" data-testid="text-complaint-description">
                {data.complaint.description}
              </p>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4" data-testid="text-location-heading">
                {t("स्थान")}
              </h3>
              <div className="flex items-start space-x-2 mb-2">
                <MapPin className="h-4 w-4 mt-1 text-muted-foreground" />
                <p className="text-muted-foreground" data-testid="text-complaint-address">
                  {data.complaint.address}
                </p>
              </div>
              {data.complaint.latitude && data.complaint.longitude && (
                <div className="text-sm text-muted-foreground">
                  <span>{t("जीपीएस:")}</span>{' '}
                  <span data-testid="text-complaint-coordinates">
                    {data.complaint.latitude}, {data.complaint.longitude}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Media Gallery */}
          {(data.complaint.imageUrl || data.complaint.videoUrl) && (
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4" data-testid="text-media-heading">
                {t("संलग्न मीडिया")}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.complaint.imageUrl && (
                  <div className="bg-muted rounded-lg p-4" data-testid="media-image">
                    <img
                      src={data.complaint.imageUrl}
                      alt="Complaint image"
                      className="w-full h-40 object-cover rounded-lg mb-2"
                    />
                    <p className="text-sm text-muted-foreground text-center">
                      {t("छवि अपलोड की गई")}
                    </p>
                  </div>
                )}
                {data.complaint.videoUrl && (
                  <div className="bg-muted rounded-lg p-4" data-testid="media-video">
                    <video
                      src={data.complaint.videoUrl}
                      controls
                      className="w-full h-40 object-cover rounded-lg mb-2"
                    />
                    <p className="text-sm text-muted-foreground text-center">
                      {t("वीडियो अपलोड किया गया")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
