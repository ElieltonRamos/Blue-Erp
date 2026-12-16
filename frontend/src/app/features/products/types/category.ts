export default interface Category {
  id?: number;
  name: string;
  active: boolean;
  onlineVisible: boolean;
  onlineSortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}
