import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Đã xảy ra sự cố khi tải dữ liệu.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyNote =
        'Hệ thống vừa gặp lỗi kết nối hoặc giới hạn quyền truy cập dữ liệu. Vui lòng tải lại trang hoặc đăng nhập đúng tài khoản được cấp quyền.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyNote =
          'Tài khoản hiện tại không đủ quyền thực hiện thao tác này. Nếu bạn là quản trị viên hoặc đại diện trường, hãy đăng nhập bằng tài khoản đã được phân quyền.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendlyNote =
          'Hạn mức truy vấn Firestore trong ngày đã đạt giới hạn (tự động đặt lại vào ngày hôm sau).';
      }

      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E4E1DA] p-6 sm:p-8">
            <p className="text-xs font-semibold text-[#C8232C]">Thông báo hệ thống</p>
            <h1 className="font-serif text-2xl font-bold text-[#18181B] mt-1">
              Không thể hoàn tất thao tác vừa rồi
            </h1>
            <p className="text-sm text-[#44403C] mt-3 leading-relaxed">
              {friendlyNote}
            </p>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded cursor-pointer"
              >
                Thử lại
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-xs font-medium text-[#44403C] border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] cursor-pointer"
              >
                Tải lại trang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
