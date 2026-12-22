import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { isDynamicImportError } from '../utils/lazyWithRetry';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText =
        'Hệ thống gặp sự cố tạm thời khi tải dữ liệu. Vui lòng tải lại trang.';
      if (isDynamicImportError(new Error(this.state.message))) {
        friendlyText =
          'Phiên bản ứng dụng vừa được cập nhật hoặc kết nối máy chủ tạm gián đoạn khi tải mô-đun. Vui lòng bấm tải lại ứng dụng để tiếp tục.';
      } else if (this.state.message.includes('permission') || this.state.message.includes('PERMISSION_DENIED')) {
        friendlyText =
          'Bạn không có quyền truy cập dữ liệu này hoặc phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại bằng Google.';
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-slate-900">
                Thông báo sự cố hiển thị
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {friendlyText}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tải lại ứng dụng</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
