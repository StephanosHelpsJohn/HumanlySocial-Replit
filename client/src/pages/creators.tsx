import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStore } from "@/store/useStore";
import CreatorCard from "@/components/CreatorCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Creators() {
  const { user } = useAuth();
  const { currentOrganization } = useStore();
  const [filters, setFilters] = useState({
    location: '',
    skills: '',
    priceRange: ''
  });

  const { data: creators, isLoading } = useQuery({
    queryKey: ['/api/creators', currentOrganization?.id, filters],
    enabled: !!currentOrganization?.id,
  });

  if (!currentOrganization) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-600">Please select an organization to view creators.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-800" data-testid="text-creators-title">
            UGC Creator Finder
          </h1>
          <p className="text-neutral-600 mt-1" data-testid="text-creators-description">
            Find and connect with talented content creators
          </p>
        </div>
        <Button 
          className="bg-primary text-white hover:bg-primary/90"
          data-testid="button-invite-creator"
        >
          <i className="fas fa-user-plus mr-2"></i>
          Invite Creator
        </Button>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle data-testid="text-search-filters-title">Search & Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Input
                placeholder="Location (e.g., San Francisco)"
                value={filters.location}
                onChange={(e) => setFilters(prev => ({ ...prev, location: e.target.value }))}
                data-testid="input-location"
              />
              <i className="fas fa-map-marker-alt absolute right-3 top-3 text-neutral-400"></i>
            </div>

            <Select value={filters.skills} onValueChange={(value) => setFilters(prev => ({ ...prev, skills: value }))}>
              <SelectTrigger data-testid="select-skills">
                <SelectValue placeholder="All Skills" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Skills</SelectItem>
                <SelectItem value="photography">Photography</SelectItem>
                <SelectItem value="video">Video Production</SelectItem>
                <SelectItem value="social">Social Media</SelectItem>
                <SelectItem value="design">Graphic Design</SelectItem>
                <SelectItem value="writing">Content Writing</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.priceRange} onValueChange={(value) => setFilters(prev => ({ ...prev, priceRange: value }))}>
              <SelectTrigger data-testid="select-price-range">
                <SelectValue placeholder="Price Range" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Ranges</SelectItem>
                <SelectItem value="0-500">$0 - $500</SelectItem>
                <SelectItem value="500-1500">$500 - $1,500</SelectItem>
                <SelectItem value="1500-5000">$1,500 - $5,000</SelectItem>
                <SelectItem value="5000+">$5,000+</SelectItem>
              </SelectContent>
            </Select>

            <Button 
              className="bg-primary text-white hover:bg-primary/90"
              data-testid="button-search"
            >
              <i className="fas fa-search mr-2"></i>
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Map View Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <span className="text-sm text-neutral-600">
            Found {creators?.length || 0} creators
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" data-testid="button-grid-view">
            <i className="fas fa-th-large mr-2"></i>
            Grid
          </Button>
          <Button variant="outline" size="sm" data-testid="button-map-view">
            <i className="fas fa-map mr-2"></i>
            Map
          </Button>
        </div>
      </div>

      {/* Creator Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="bg-gray-200 h-64 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : creators && creators.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {creators.map((creator) => (
            <CreatorCard key={creator.id} creator={creator} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <i className="fas fa-users text-6xl text-neutral-300 mb-4"></i>
            <h3 className="text-lg font-semibold text-neutral-800 mb-2" data-testid="text-no-creators-title">
              No creators found
            </h3>
            <p className="text-neutral-600 mb-6" data-testid="text-no-creators-description">
              Try adjusting your search filters or invite new creators to join your network.
            </p>
            <Button 
              className="bg-primary text-white hover:bg-primary/90"
              data-testid="button-invite-first-creator"
            >
              <i className="fas fa-user-plus mr-2"></i>
              Invite Your First Creator
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
