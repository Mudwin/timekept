export type TakenPrecision = "day" | "month";

export interface LocationRow {
  id: string;
  name: string | null;
  lat: number;
  lng: number;
  created_at: string;
}

export interface PhotoRow {
  id: string;
  location_id: string;
  url: string;
  taken_at: string;
  taken_precision: TakenPrecision;
  created_at: string;
}

export type LocationInsert = Omit<LocationRow, "id" | "created_at"> & {
  id?: string;
  created_at?: string;
};

export type PhotoInsert = Omit<PhotoRow, "id" | "created_at"> & {
  id?: string;
  created_at?: string;
};

export interface Database {
  public: {
    Tables: {
      locations: {
        Row: LocationRow;
        Insert: LocationInsert;
        Update: Partial<LocationInsert>;
      };
      photos: {
        Row: PhotoRow;
        Insert: PhotoInsert;
        Update: Partial<PhotoInsert>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
