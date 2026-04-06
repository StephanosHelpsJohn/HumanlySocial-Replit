import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, CalendarIcon } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ContentPiece, platformIcons } from "./types";
import { MediaPreview } from "./MediaPreview";

interface FormData {
  title: string;
  caption: string;
  platforms: string[];
  scheduledFor: string;
}

interface ContentDialogProps {
  dialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  editingContent: ContentPiece | null;
  selectedDate: Date | null;
  setSelectedDate: (date: Date | null) => void;
  formData: FormData;
  setFormData: (data: FormData | ((prev: FormData) => FormData)) => void;
  selectedMedia: File | null;
  mediaPreview: string | null;
  setSelectedMedia: (file: File | null) => void;
  setMediaPreview: (preview: string | null) => void;
  selectedCoverPhoto: File | null;
  coverPhotoPreview: string | null;
  setSelectedCoverPhoto: (file: File | null) => void;
  setCoverPhotoPreview: (preview: string | null) => void;
  handleMediaChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCoverPhotoChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handlePlatformToggle: (platform: string) => void;
  handleUpdateContent: () => void;
  handleCreateContent: () => void;
  isCreatePending: boolean;
  isUpdatePending: boolean;
}

export function ContentDialog({
  dialogOpen,
  setDialogOpen,
  editingContent,
  selectedDate,
  setSelectedDate,
  formData,
  setFormData,
  selectedMedia,
  mediaPreview,
  setSelectedMedia,
  setMediaPreview,
  selectedCoverPhoto,
  coverPhotoPreview,
  setSelectedCoverPhoto,
  setCoverPhotoPreview,
  handleMediaChange,
  handleCoverPhotoChange,
  handlePlatformToggle,
  handleUpdateContent,
  handleCreateContent,
  isCreatePending,
  isUpdatePending
}: ContentDialogProps) {
  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] bg-white border border-gray-200 shadow-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingContent ? 'Edit Content' : 'Create New Content'}</DialogTitle>
          <DialogDescription>
            {editingContent ? 'Update' : 'Schedule'} content for {selectedDate?.toLocaleDateString()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter content title..."
              data-testid="input-content-title"
            />
          </div>

          <div>
            <Label htmlFor="caption">Caption</Label>
            <Textarea
              id="caption"
              value={formData.caption}
              onChange={(e) => setFormData(prev => ({ ...prev, caption: e.target.value }))}
              placeholder="Write your caption..."
              rows={4}
              data-testid="textarea-content-caption"
            />
          </div>

          <div>
            <Label htmlFor="media">Image/Photo/Video</Label>
            <div className="mt-2">
              <input
                type="file"
                id="media"
                accept="image/*,video/*"
                onChange={handleMediaChange}
                className="hidden"
                data-testid="input-content-media"
              />

              {/* Show existing media as clickable for replacement, or new media preview, or upload box */}
              {(editingContent && editingContent.mediaAssets && editingContent.mediaAssets.length > 0 && !mediaPreview) ? (
                <label
                  htmlFor="media"
                  className="block cursor-pointer"
                >
                  <div className="text-sm text-gray-600 mb-2">Current Media:</div>
                  <div className="relative group">
                    <MediaPreview mediaAssetIds={editingContent.mediaAssets} coverPhoto={editingContent.coverPhoto} />
                    <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg">
                      <div className="text-white text-center">
                        <Plus className="w-8 h-8 mb-2 mx-auto" />
                        <p className="text-sm font-semibold">Click to replace</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-2">Click on the image above to replace it</div>
                </label>
              ) : (
                <label
                  htmlFor="media"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                >
                  {mediaPreview ? (
                    selectedMedia?.type.startsWith('video/') ? (
                      <video
                        src={mediaPreview}
                        className="w-full h-full object-cover rounded-lg"
                        controls
                        data-testid="video-content-preview"
                      />
                    ) : (
                      <img
                        src={mediaPreview}
                        alt="Preview"
                        className="w-full h-full object-cover rounded-lg"
                        data-testid="img-content-preview"
                      />
                    )
                  ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Plus className="w-8 h-8 mb-2 text-gray-500" />
                      <p className="mb-2 text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span> an image or video
                      </p>
                      <p className="text-xs text-gray-500">PNG, JPG, GIF, MP4, MOV up to 50MB</p>
                    </div>
                  )}
                </label>
              )}

              {selectedMedia && (
                <div className="mt-2 flex items-center justify-between text-sm text-gray-600">
                  <span>{selectedMedia.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedMedia(null);
                      setMediaPreview(null);
                    }}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Cover Photo */}
          <div>
            <Label htmlFor="cover-photo">Cover Photo (Optional)</Label>
            <div className="mt-2">
              <input
                type="file"
                id="cover-photo"
                accept="image/*"
                onChange={handleCoverPhotoChange}
                className="hidden"
                data-testid="input-cover-photo"
              />

              {coverPhotoPreview ? (
                <div>
                  <div className="text-sm text-gray-600 mb-2">Cover Photo:</div>
                  <label
                    htmlFor="cover-photo"
                    className="block cursor-pointer relative group"
                  >
                    <div className="w-full h-32 rounded-md mb-3 overflow-hidden bg-gray-100 relative">
                      <img
                        src={coverPhotoPreview}
                        alt="Cover Photo"
                        className="w-full h-full object-cover"
                        data-testid="img-cover-photo-preview"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="text-white text-center">
                          <Plus className="w-8 h-8 mb-2 mx-auto" />
                          <p className="text-sm font-semibold">Click to replace</p>
                        </div>
                      </div>
                    </div>
                  </label>
                  <div className="text-xs text-gray-500 mb-2">Click on the image above to replace it</div>
                  {selectedCoverPhoto && (
                    <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                      <span>{selectedCoverPhoto.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedCoverPhoto(null);
                          setCoverPhotoPreview(editingContent?.coverPhoto || null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <label
                  htmlFor="cover-photo"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Plus className="w-8 h-8 mb-2 text-gray-500" />
                    <p className="mb-2 text-sm text-gray-500">
                      <span className="font-semibold">Click to upload</span> a cover photo
                    </p>
                    <p className="text-xs text-gray-500">This image will be used as the thumbnail for your content card</p>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF up to 50MB</p>
                  </div>
                </label>
              )}
            </div>
          </div>

          {/* Date Picker */}
          <div>
            <Label>Scheduled Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={`w-full justify-start text-left font-normal mt-2 ${
                    !selectedDate && "text-muted-foreground"
                  }`}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-white border border-gray-200 shadow-lg" align="start">
                <CalendarComponent
                  mode="single"
                  selected={selectedDate || undefined}
                  onSelect={(date) => setSelectedDate(date || null)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Label>Platforms</Label>
            <div className="grid grid-cols-2 gap-3 mt-2">
              {Object.entries(platformIcons).map(([key, platform]) => {
                const Icon = platform.icon;
                const isSelected = formData.platforms.includes(key);

                return (
                  <Button
                    key={key}
                    variant="outline"
                    onClick={() => handlePlatformToggle(key)}
                    className={`justify-start border-2 ${
                      isSelected
                        ? 'bg-blue-100 border-blue-500 text-blue-700 hover:bg-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                    data-testid={`button-platform-${key}`}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {platform.name}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setDialogOpen(false)} data-testid="button-cancel-content">
            Cancel
          </Button>
          <Button
            onClick={editingContent ? handleUpdateContent : handleCreateContent}
            disabled={!formData.title || !formData.caption || isCreatePending || isUpdatePending}
            data-testid={editingContent ? "button-update-content" : "button-create-content"}
          >
            {(isCreatePending || isUpdatePending) ? (editingContent ? 'Updating...' : 'Creating...') : (editingContent ? 'Update Content' : 'Create Content')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
