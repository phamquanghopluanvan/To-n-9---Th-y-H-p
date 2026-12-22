// Ambient TypeScript declarations for heavy browser-only libraries loaded via CDN ESM at runtime.

declare module 'firebase/app' {
  export interface FirebaseApp {
    name: string;
    options: Record<string, unknown>;
  }
  export function initializeApp(options: Record<string, unknown>, name?: string): FirebaseApp;
}

declare module 'firebase/auth' {
  import type { FirebaseApp } from 'firebase/app';

  export interface UserInfo {
    displayName: string | null;
    email: string | null;
    phoneNumber: string | null;
    photoURL: string | null;
    providerId: string;
    uid: string;
  }

  export interface User extends UserInfo {
    emailVerified: boolean;
    isAnonymous: boolean;
    tenantId: string | null;
    providerData: UserInfo[];
    getIdToken: (forceRefresh?: boolean) => Promise<string>;
  }

  export interface Auth {
    currentUser: User | null;
    app: FirebaseApp;
    onAuthStateChanged(
      nextOrObserver: (user: User | null) => void,
      error?: (err: Error) => void,
      completed?: () => void
    ): () => void;
  }

  export interface UserCredential {
    user: User;
  }

  export class GoogleAuthProvider {
    setCustomParameters(customOAuthParameters: Record<string, string>): GoogleAuthProvider;
  }

  export function getAuth(app?: FirebaseApp): Auth;
  export function onAuthStateChanged(
    auth: Auth,
    nextOrObserver: (user: User | null) => void,
    error?: (err: Error) => void,
    completed?: () => void
  ): () => void;
  export function signInWithPopup(auth: Auth, provider: GoogleAuthProvider): Promise<UserCredential>;
  export function signOut(auth: Auth): Promise<void>;
}

declare module 'firebase/firestore' {
  import type { FirebaseApp } from 'firebase/app';

  export type Unsubscribe = () => void;
  export type DocumentData = Record<string, any>;

  export interface Firestore {}
  export interface DocumentReference<T = DocumentData> {
    id: string;
    path: string;
  }
  export interface CollectionReference<T = DocumentData> {
    id: string;
    path: string;
  }
  export interface Query<T = DocumentData> {}
  export interface QueryConstraint {}

  export interface SnapshotMetadata {
    fromCache: boolean;
    hasPendingWrites: boolean;
  }

  export interface DocumentSnapshot<T = DocumentData> {
    id: string;
    ref: DocumentReference<T>;
    metadata: SnapshotMetadata;
    exists(): boolean;
    data(): T;
  }

  export interface QueryDocumentSnapshot<T = DocumentData> extends DocumentSnapshot<T> {
    data(): T;
  }

  export interface QuerySnapshot<T = DocumentData> {
    docs: QueryDocumentSnapshot<T>[];
    empty: boolean;
    size: number;
    metadata: SnapshotMetadata;
    forEach(callback: (result: QueryDocumentSnapshot<T>) => void): void;
  }

  export interface Transaction {
    get<T = DocumentData>(documentRef: DocumentReference<T>): Promise<DocumentSnapshot<T>>;
    set<T = DocumentData>(documentRef: DocumentReference<T>, data: T, options?: { merge?: boolean }): Transaction;
    update(documentRef: DocumentReference, data: Record<string, any>): Transaction;
    delete(documentRef: DocumentReference): Transaction;
  }

  export interface WriteBatch {
    set<T = DocumentData>(documentRef: DocumentReference<T>, data: T, options?: { merge?: boolean }): WriteBatch;
    update(documentRef: DocumentReference, data: Record<string, any>): WriteBatch;
    delete(documentRef: DocumentReference): WriteBatch;
    commit(): Promise<void>;
  }

  export class Timestamp {
    seconds: number;
    nanoseconds: number;
    constructor(seconds: number, nanoseconds: number);
    toMillis(): number;
    toDate(): Date;
    static now(): Timestamp;
    static fromMillis(milliseconds: number): Timestamp;
    static fromDate(date: Date): Timestamp;
  }

  export function initializeFirestore(
    app: FirebaseApp,
    settings: Record<string, unknown>,
    databaseId?: string
  ): Firestore;
  export function collection(firestore: Firestore | DocumentReference, path: string, ...pathSegments: string[]): CollectionReference;
  export function doc(firestore: Firestore | CollectionReference | DocumentReference, path?: string, ...pathSegments: string[]): DocumentReference;
  export function query(query: Query | CollectionReference, ...queryConstraints: QueryConstraint[]): Query;
  export function where(fieldPath: string, opStr: string, value: unknown): QueryConstraint;
  export function orderBy(fieldPath: string, directionStr?: 'asc' | 'desc'): QueryConstraint;
  export function limit(limit: number): QueryConstraint;
  export function getDoc(reference: DocumentReference): Promise<DocumentSnapshot>;
  export function getDocFromServer(reference: DocumentReference): Promise<DocumentSnapshot>;
  export function getDocs(query: Query | CollectionReference): Promise<QuerySnapshot>;
  export function getDocsFromServer(query: Query | CollectionReference): Promise<QuerySnapshot>;
  export function setDoc(reference: DocumentReference, data: DocumentData, options?: { merge?: boolean }): Promise<void>;
  export function updateDoc(reference: DocumentReference, data: DocumentData): Promise<void>;
  export function deleteDoc(reference: DocumentReference): Promise<void>;
  export function serverTimestamp(): any;
  export function writeBatch(firestore: Firestore): WriteBatch;
  export function runTransaction<T>(firestore: Firestore, updateFunction: (transaction: Transaction) => Promise<T>): Promise<T>;
  export function onSnapshot(
    reference: DocumentReference,
    onNext: (snapshot: DocumentSnapshot) => void,
    onError?: (error: Error) => void
  ): Unsubscribe;
  export function onSnapshot(
    reference: DocumentReference,
    options: { includeMetadataChanges?: boolean },
    onNext: (snapshot: DocumentSnapshot) => void,
    onError?: (error: Error) => void
  ): Unsubscribe;
  export function onSnapshot(
    query: Query | CollectionReference,
    onNext: (snapshot: QuerySnapshot) => void,
    onError?: (error: Error) => void
  ): Unsubscribe;
  export function onSnapshot(
    query: Query | CollectionReference,
    options: { includeMetadataChanges?: boolean },
    onNext: (snapshot: QuerySnapshot) => void,
    onError?: (error: Error) => void
  ): Unsubscribe;
}

declare module 'docx' {
  export const AlignmentType: Record<string, any>;
  export const BorderStyle: Record<string, any>;
  export const ShadingType: Record<string, any>;
  export const TableLayoutType: Record<string, any>;
  export const VerticalAlign: Record<string, any>;
  export const VerticalMergeType: Record<string, any>;
  export const WidthType: Record<string, any>;
  export const PageNumber: Record<string, any>;
  export class Document {
    constructor(options: any);
  }
  export class Footer {
    constructor(options: any);
  }
  export class Paragraph {
    constructor(options: any);
  }
  export class TextRun {
    constructor(options: any);
  }
  export class ImageRun {
    constructor(options: any);
  }
  export class Table {
    constructor(options: any);
  }
  export class TableRow {
    constructor(options: any);
  }
  export class TableCell {
    constructor(options: any);
  }
  export class ImportedXmlComponent {
    constructor(rootKey: string);
    static fromXmlString(xmlString: string): ImportedXmlComponent;
  }
  export const Packer: {
    toBlob(doc: Document): Promise<Blob>;
    toBuffer(doc: Document): Promise<Uint8Array>;
    toArrayBuffer(doc: Document): Promise<ArrayBuffer>;
  };
}

declare module 'docx/math' {
  export class Math {
    constructor(options: any);
  }
  export class MathRun {
    constructor(text: string);
  }
  export function latexToMath(latex: string): any;
}

declare module 'jspdf' {
  export class jsPDF {
    constructor(options?: any);
    addPage(format?: any, orientation?: any): this;
    addImage(...args: any[]): this;
    save(filename?: string): void;
    output(type: 'blob'): Blob;
    output(type?: string): any;
    internal: {
      pageSize: {
        getWidth(): number;
        getHeight(): number;
      };
    };
  }
  export default jsPDF;
}

declare module 'html2canvas-pro' {
  export default function html2canvas(element: HTMLElement, options?: Record<string, any>): Promise<HTMLCanvasElement>;
}

declare module 'xlsx' {
  export interface CellObject {
    t: string;
    v?: any;
    z?: string;
    [key: string]: any;
  }
  export type WorkSheet = Record<string, any>;
  export type WorkBook = {
    SheetNames: string[];
    Sheets: Record<string, WorkSheet>;
  };
  export const utils: {
    aoa_to_sheet(data: any[][], opts?: any): WorkSheet;
    json_to_sheet(data: any[], opts?: any): WorkSheet;
    sheet_to_json<T = any>(worksheet: WorkSheet, opts?: any): T[];
    book_new(): WorkBook;
    book_append_sheet(workbook: WorkBook, worksheet: WorkSheet, name?: string): void;
    decode_range(range: string): { s: { c: number; r: number }; e: { c: number; r: number } };
    decode_col(colstr: string): number;
    encode_cell(cell: { c: number; r: number }): string;
    [key: string]: any;
  };
  export function read(data: any, opts?: any): WorkBook;
  export function write(wb: WorkBook, opts?: any): any;
  export function writeFile(wb: WorkBook, filename: string, opts?: any): void;
}
