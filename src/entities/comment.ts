export type ReelCommentReply = {
  id: string;
  authorName: string;
  authorAvatarUrl: string;
  authorCompany?: string;
  authorCountry?: string;
  isVerified?: boolean;
  content: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
};

export type ReelComment = {
  id: string;
  /** The seek commented on; empty for a product comment. */
  reelId: string;
  /** The product commented on (photo cards); undefined for a seek comment. */
  productId?: string;
  authorName: string;
  authorAvatarUrl: string;
  authorCompany?: string;
  authorCountry?: string;
  isVerified?: boolean;
  content: string;
  createdAt: string;
  likes: number;
  likedByMe?: boolean;
  replies: ReelCommentReply[];
};
