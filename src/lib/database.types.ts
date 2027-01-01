export type TakenPrecision = "day" | "month";

export type LocationRow = {
  id: string;
  lat: number;
  lng: number;
  created_at: string;
};

export type PhotoRow = {
  id: string;
  location_id: string;
  url: string;
  taken_at: string;
  taken_precision: TakenPrecision;
  created_at: string;
};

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
        Relationships: [
          {
            foreignKeyName: "photos_location_id_fkey";
            columns: ["id"];
            isOneToOne: false;
            referencedRelation: "photos";
            referencedColumns: ["location_id"];
          },
        ];
      };
      photos: {
        Row: PhotoRow;
        Insert: PhotoInsert;
        Update: Partial<PhotoInsert>;
        Relationships: [
          {
            foreignKeyName: "photos_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
