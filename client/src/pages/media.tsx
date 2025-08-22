import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import { apiRequest } from "@/lib/queryClient";
import { ObjectUploader } from "@/components/ObjectUploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { generateVideoThumbnail } from "@/utils/videoThumbnail";
import { FileText, File, Image, Video, Download, FileSpreadsheet, FileImage, FileArchive, FileCode } from "lucide-react";

// Helper function to get appropriate file icon based on MIME type
const getFileIcon = (mimeType: string, size: number = 48) => {
  const className = `w-${size/4} h-${size/4} text-neutral-400`;
  
  if (mimeType.includes('pdf')) {
    return <FileText className={className} style={{color: '#DC2626'}} />;
  } else if (mimeType.includes('word') || mimeType.includes('document')) {
    return <FileText className={className} style={{color: '#2563EB'}} />;
  } else if (mimeType.includes('excel') || mimeType.includes('sheet')) {
    return <FileSpreadsheet className={className} style={{color: '#059669'}} />;
  } else if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) {
    return <FileImage className={className} style={{color: '#DC2626'}} />;
  } else if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('archive')) {
    return <FileArchive className={className} />;
  } else if (mimeType.includes('json') || mimeType.includes('javascript') || mimeType.includes('html') || mimeType.includes('css')) {
    return <FileCode className={className} style={{color: '#7C3AED'}} />;
  } else {
    return <File className={className} />;
  }
};

export default function Media() {
  const { user } = useAuth();
  const { currentOrganization } = useStore();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  const { data: mediaAssets, isLoading } = useQuery({
    queryKey: ['/api/media', currentOrganization?.id],
    enabled: !!currentOrganization?.id,
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('PUT', '/api/media', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media', currentOrganization?.id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (mediaId: string) => {
      return await apiRequest('DELETE', `/api/media/${mediaId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/media', currentOrganization?.id] });
      toast({
        title: "Success",
        description: "Media file deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to delete media file",
        variant: "destructive",
      });
    },
  });

  const handleGetUploadParameters = async () => {
    const response = await apiRequest('POST', '/api/objects/upload', {});
    const data = await response.json();
    return {
      method: 'PUT' as const,
      url: data.uploadURL,
    };
  };

  const handleUploadComplete = async (result: any) => {
    if (result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      await uploadMutation.mutateAsync({
        mediaURL: uploadedFile.uploadURL,
        organizationId: currentOrganization?.id,
        filename: uploadedFile.name,
        originalName: uploadedFile.name,
        mimeType: uploadedFile.type,
        size: uploadedFile.size,
        tags: [],
        metadata: {}
      });
    }
  };

  const filteredAssets = Array.isArray(mediaAssets) ? mediaAssets.filter((asset: any) => {
    const matchesSearch = asset.originalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (asset.tags && asset.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase())));
    
    const matchesFilter = filterType === 'all' ||
                         (filterType === 'image' && asset.mimeType.startsWith('image/')) ||
                         (filterType === 'video' && asset.mimeType.startsWith('video/')) ||
                         (filterType === 'document' && !asset.mimeType.startsWith('image/') && !asset.mimeType.startsWith('video/') && !asset.mimeType.startsWith('audio/'));
    
    return matchesSearch && matchesFilter;
  }) : [];

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Please select an organization to view media.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800" data-testid="text-media-title">
            Media Library
          </h1>
          <p className="text-neutral-600 mt-1" data-testid="text-media-description">
            Upload and manage your images and videos of any format
          </p>
        </div>
        <ObjectUploader
          maxNumberOfFiles={10}
          maxFileSize={100 * 1024 * 1024} // 100MB for videos
          onGetUploadParameters={handleGetUploadParameters}
          onComplete={handleUploadComplete}
          buttonClassName="bg-primary text-white hover:bg-primary/90"
        >
          <div className="flex items-center gap-2">
            <i className="fas fa-plus"></i>
            <span>Add Media</span>
          </div>
        </ObjectUploader>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle data-testid="text-search-filters-title">Search & Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <Input
                placeholder="Search files by name or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                data-testid="input-search-media"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-48" data-testid="select-media-type">
                <SelectValue placeholder="File Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="image">Images</SelectItem>
                <SelectItem value="video">Videos</SelectItem>
                <SelectItem value="document">Documents</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" data-testid="button-grid-view">
              <i className="fas fa-th-large"></i>
            </Button>
            <Button variant="outline" data-testid="button-list-view">
              <i className="fas fa-list"></i>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Upload Content Button */}
      <div className="flex justify-start mb-6">
        <ObjectUploader
          maxNumberOfFiles={10}
          maxFileSize={100 * 1024 * 1024} // 100MB for videos
          onGetUploadParameters={handleGetUploadParameters}
          onComplete={handleUploadComplete}
          buttonClassName="bg-blue-600 text-white hover:bg-blue-700 px-6 py-3 text-lg font-semibold shadow-lg"
        >
          <div className="flex items-center gap-3">
            <i className="fas fa-upload text-xl"></i>
            <span>Upload Content</span>
          </div>
        </ObjectUploader>
      </div>

      {/* Media Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 h-48 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : filteredAssets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredAssets.map((asset: any) => (
            <Card key={asset.id} className="group hover:shadow-md transition-shadow cursor-pointer" data-testid={`media-item-${asset.id}`}>
              <CardContent className="p-0">
                <div className="relative">
                  {asset.mimeType.startsWith('image/') ? (
                    <img
                      src={asset.thumbnailUrl || asset.url}
                      alt={asset.originalName}
                      className="w-full h-48 object-cover rounded-t-lg"
                    />
                  ) : asset.mimeType.startsWith('video/') ? (
                    <div className="relative w-full h-48 bg-neutral-900 rounded-t-lg flex items-center justify-center">
                      {asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={`${asset.originalName} thumbnail`}
                          className="w-full h-48 object-cover rounded-t-lg"
                        />
                      ) : (
                        <i className="fas fa-play-circle text-white text-4xl"></i>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center">
                        <i className="fas fa-play-circle text-white text-4xl opacity-80"></i>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full h-48 bg-gradient-to-br from-neutral-50 to-neutral-100 rounded-t-lg flex flex-col items-center justify-center border-2 border-dashed border-neutral-200">
                      {getFileIcon(asset.mimeType, 48)}
                      <span className="text-xs text-neutral-500 mt-2 font-medium">
                        {asset.mimeType.split('/')[1]?.toUpperCase() || 'FILE'}
                      </span>
                    </div>
                  )}
                  
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="sm" variant="secondary" data-testid={`button-more-options-${asset.id}`}>
                          <i className="fas fa-ellipsis-v"></i>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem 
                          onClick={() => window.open(asset.url, '_blank')}
                          data-testid={`button-download-${asset.id}`}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this media file?')) {
                              deleteMutation.mutate(asset.id);
                            }
                          }}
                          className="text-red-600 focus:text-red-600"
                          data-testid={`button-delete-${asset.id}`}
                        >
                          <i className="fas fa-trash mr-2"></i>
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
                
                <div className="p-4">
                  <h3 className="font-medium text-neutral-800 truncate mb-2" title={asset.originalName}>
                    {asset.originalName}
                  </h3>
                  
                  <div className="flex items-center justify-between text-sm text-neutral-600 mb-2">
                    <span>{(asset.size / 1024 / 1024).toFixed(1)} MB</span>
                    <span>{new Date(asset.createdAt).toLocaleDateString()}</span>
                  </div>
                  
                  {asset.tags && asset.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {asset.tags.slice(0, 2).map((tag: string, index: number) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                      {asset.tags.length > 2 && (
                        <Badge variant="secondary" className="text-xs">
                          +{asset.tags.length - 2}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <i className="fas fa-images text-6xl text-neutral-300 mb-4"></i>
            <h3 className="text-lg font-semibold text-neutral-800 mb-2" data-testid="text-no-media-title">
              No media files found
            </h3>
            <p className="text-neutral-600 mb-6" data-testid="text-no-media-description">
              Upload your images and videos to get started with your media library.
            </p>
            <ObjectUploader
              maxNumberOfFiles={10}
              maxFileSize={100 * 1024 * 1024}
              onGetUploadParameters={handleGetUploadParameters}
              onComplete={handleUploadComplete}
              buttonClassName="bg-primary text-white hover:bg-primary/90"
            >
              <div className="flex items-center gap-2">
                <i className="fas fa-plus"></i>
                <span>Add Media</span>
              </div>
            </ObjectUploader>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
