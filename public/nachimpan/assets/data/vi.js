/* 🧭 나침반 · Compass — Tiếng Việt */
window.COMPASS_I18N = window.COMPASS_I18N || {};
window.COMPASS_I18N.vi = {
  code: 'vi',
  native: 'Tiếng Việt',
  english: 'Vietnamese',
  locale: 'vi-VN',
  htmlLang: 'vi',
  brand: 'La bàn',

  ui: {
    heroH: 'Biết mình là ai.<br>Vậy sao vẫn đứng yên?',
    langTitle: 'Ngôn ngữ',
    tagline: 'Năm phút cho bạn mã bốn chữ và <b>liệu bạn có đang thật sự dừng lại</b>.',
    chips: ['30 câu', '~5 phút', 'Miễn phí'],
    feats: [
      { ico: 'code', tx: '<b>Mã bốn chữ</b> nhìn một lần là nhớ, kiểu MBTI.' },
      { ico: 'flask', tx: 'Câu hỏi phỏng theo các phát biểu <b>Big Five (IPIP)</b> công khai, chia thành bốn trục.' },
      { ico: 'check', tx: 'Điểm tính cách đặt cạnh <b>những gì bạn thật sự đã thử trong năm qua</b>. Người chỉ nói và người đã thử sẽ tách ra.' }
    ],
    start: 'Bắt đầu kiểm tra',
    mini: 'Không cần đăng nhập. Kết quả chỉ lưu trên máy này.',

    progress: '{n} / {total}',
    back: 'Quay lại',
    qtag: 'Kiểm tra hành vi',
    scaleAgree: ['Hoàn toàn không', 'Không hẳn', 'Bình thường', 'Hơi đúng', 'Rất đúng'],
    scaleFreq: ['Không bao giờ', 'Hiếm khi', 'Thỉnh thoảng', 'Thường xuyên', 'Gần như luôn'],
    hintAgree: 'Không có đáp án đúng. Chọn bên gần với bạn hiện tại.',
    hintFreq: 'Hãy nghĩ về mười hai tháng qua.',

    eyebrow: 'Mã của bạn',
    diag: 'Hiện tại bạn là <b>{name}</b>.',
    axesTitle: 'Bốn trục của bạn',
    axesSub: '4 trục',
    modeBadge: 'Thận trọng hay dừng lại',
    trialLabel: 'Chỉ số thử',
    stallLabel: 'Chỉ số trì hoãn',
    actionsTitle: 'Tuần này đổi gì',
    actionsSub: '7 ngày',
    actionsHint: 'Ô đã tick được lưu trên máy này.',
    retestTitle: 'Sáu tuần nữa làm lại',
    retestBody: 'Một thói quen cần khoảng sáu tuần mới thành hình. Làm lại lúc đó để xem điều gì đã thay đổi.',
    retestDateLabel: 'Ngày kiểm tra tới',
    saved: 'Kết quả này đã được lưu trên máy.',
    restart: 'Làm lại',
    share: 'Sao chép kết quả',
    copied: 'Đã sao chép',
    histTitle: 'Kết quả trước',
    cmpSame: 'Cùng mã với lần kiểm tra {date}.',
    cmpDiff: 'Lần kiểm tra {date} của bạn là {prev}.',
    note: 'Mã bốn chữ là cách chúng tôi tự tóm Big Five thành bốn chữ, không phải một thang đo đã công bố. Độ chính xác phụ thuộc vào mức trung thực khi trả lời và vào ghi chép hành vi sau đó. Đây là chiếc la bàn, không phải bản án.',
    foot: 'Câu hỏi phỏng theo các phát biểu IPIP (Big Five) công khai, chia thành bốn trục. Dựa trên tự khai, không phải chẩn đoán y khoa.'
  },

  axes: {
    1: { plus: 'Thúc đẩy', minus: 'Thận trọng' },
    2: { plus: 'Làm', minus: 'Lập kế hoạch' },
    3: { plus: 'Lạc quan', minus: 'Cảnh giác' },
    4: { plus: 'Đám đông', minus: 'Một mình' }
  },

  items: {
    q1: 'Trước mặt người khác, tôi nói rõ điều mình nghĩ.',
    q2: 'Vừa nghĩ ra là tôi bắt tay làm ngay.',
    q3: 'Tôi thường tin mọi việc sẽ ổn.',
    q4: 'Ở cạnh mọi người làm tôi có năng lượng.',
    q5: 'Trong một năm qua, tôi đã bắt đầu một việc mình chưa từng làm.',
    q6: 'Điều mình muốn thì tôi đẩy tới cùng.',
    q7: 'Trước khi bắt đầu, tôi sắp thứ tự và cách làm trước.',
    q8: 'Chuyện nhỏ cũng làm tôi lo trước.',
    q9: 'Tôi rất cần thời gian ở một mình.',
    q10: 'Việc tôi cho là không được thì tôi bỏ qua mà không kiểm lại.',
    q11: 'Việc mới thì tôi thường là người giơ tay trước.',
    q12: 'Chưa sẵn sàng tôi vẫn làm trước rồi sửa dần.',
    q13: 'Thất bại tôi vẫn tin mình làm lại được.',
    q14: 'Người mới gặp tôi cũng nói trước.',
    q15: 'Trong một năm qua, việc tôi bắt đầu thì tôi làm đến cùng.',
    q16: 'Trước khi quyết, tôi nghĩ trước xem người khác sẽ nhìn thế nào.',
    q17: 'Chưa chuẩn bị hoàn hảo thì tôi không bắt đầu.',
    q18: 'Tôi nghĩ đến trường hợp xấu nhất trước.',
    q19: 'Làm một mình tôi thấy dễ chịu hơn làm cùng nhóm.',
    q20: 'Có việc tôi cứ để đó rồi không bắt đầu được.',
    q21: 'Thấy rủi ro thì dù có lợi tôi cũng không làm.',
    q22: 'Tay tôi thường làm trước khi tôi lập kế hoạch.',
    q23: 'Nhìn chung lòng tôi nhẹ và thoải mái.',
    q24: 'Khi khó khăn, tôi nói ngay với ai đó.',
    q25: 'Dù chưa chắc, tôi cũng thử một bản nhỏ trước.',
    q26: 'Tôi chờ người khác đứng ra hơn là tự mình đứng ra.',
    q27: 'Trước khi nhận việc, tôi tính xem sẽ mất bao lâu.',
    q28: 'Đã bắt đầu lo thì tôi lo rất lâu.',
    q29: 'Tôi phải tự sắp xếp mới ra câu trả lời.',
    q30: 'Việc tôi chưa từng làm mà tôi vẫn kết luận là không được.'
  },

  types: {
    DAOS: 'Người mở đường',
    DAOL: 'Tay chơi đơn độc',
    DAGS: 'Chỉ huy tại chỗ',
    DAGL: 'Người hành động tự do',
    DPOS: 'Kiến trúc sư tổng thể',
    DPOL: 'Chiến lược gia tham vọng',
    DPGS: 'Chỉ huy chặt chẽ',
    DPGL: 'Chiến lược gia đơn độc',
    RAOS: 'Người hành động ấm áp',
    RAOL: 'Người hành động lặng lẽ',
    RAGS: 'Người quản lý đáng tin',
    RAGL: 'Người giữ gìn kỹ càng',
    RPOS: 'Người khuyên nhẹ nhàng',
    RPOL: 'Người quan sát điềm tĩnh',
    RPGS: 'Người gác an toàn',
    RPGL: 'Nhà phân tích thận trọng'
  },

  pole: {
    D: 'Bạn làm trước rồi chỉnh sau, nên quyết nhanh, đôi khi chuẩn bị còn mỏng.',
    R: 'Bạn xem lại một lần nữa trước khi làm, nên quyết chậm nhưng ít sai lớn.',
    A: 'Ý vừa đến là bạn bắt tay làm, nên khởi đầu nhanh, còn đi đến cuối mới là phép thử.',
    P: 'Phải sắp xếp thứ tự mới yên tâm, nên khởi đầu chậm nhưng ít đổ vỡ giữa đường.',
    O: 'Bạn nhìn về phía có thể thành, nên thử nhiều, và đôi khi thấy tín hiệu rủi ro muộn.',
    G: 'Bạn nhìn về phía có thể hỏng, nên ít bị tổn thất lớn, nhưng dễ trì hoãn chính việc bắt đầu.',
    S: 'Bạn nghĩ bằng cách nói với người khác, nên ít khi ôm một việc một mình quá lâu.',
    L: 'Bạn phải tự sắp xếp mới ra câu trả lời, nên ở trong đám đông lâu sẽ nhanh mệt.'
  },

  modes: {
    verified: {
      title: 'Sự thận trọng của bạn hiện đã có kiểm chứng',
      body: 'Câu trả lời nghiêng về thận trọng, nhưng năm qua bạn thật sự đã thử (thử {trial}, trì hoãn {stall}). Bạn không phải người nói “không được” mà không có gì phía sau: bạn thử rồi mới đánh giá. Điều bạn cần bây giờ không phải cẩn thận hơn, mà là ghi lại những gì đã thử.',
      actions: [
        'Viết ra một việc bạn đã thử trong năm qua và đã thành (5 phút).',
        'Chọn một việc bạn hay nói “không được” và tách thành “đã kiểm” và “chưa từng thử”.',
        'Đẩy việc đã thử đó thêm một bước.'
      ]
    },
    stalled: {
      title: 'Hiện không phải thận trọng, mà là đang dừng',
      body: 'Câu trả lời nghiêng về thận trọng, số lần thử thật ít (thử {trial}) và tín hiệu trì hoãn cao (trì hoãn {stall}). Câu “không được” đó nhiều khả năng là né tránh, không phải kết luận đã kiểm. Người thận trọng và người đang dừng nói những lời giống nhau; chỉ khác ở chỗ có thử hay không.',
      actions: [
        'Hôm nay, lấy một việc bạn nói “không được” và làm bản tối thiểu 30 phút.',
        'Viết ba lý do nó không được, rồi thật sự kiểm tra một lý do.',
        'Tuần này hỏi mười phút một người đã làm việc đó.'
      ]
    },
    impulsive: {
      title: 'Bạn dám thử. Điều quan trọng là làm xong',
      body: 'Sức bắt đầu lớn (thử {trial}) nhưng tín hiệu kết thúc yếu (trì hoãn {stall}). Thử nhiều mà không chọn một nên kết quả bị tản ra. Điều bạn cần bây giờ không phải bắt đầu thêm, mà là làm xong một việc.',
      actions: [
        'Chọn một việc đang mở và bảy ngày chỉ làm việc đó.',
        'Hôm nay làm xong một việc còn dở rồi tick.',
        'Tuần này ý mới chỉ ghi lại, chưa bắt đầu.'
      ]
    },
    momentum: {
      title: 'Hiện bạn đang đi tốt',
      body: 'Bạn đã có những lần thử thật (thử {trial}) và tín hiệu trì hoãn thấp (trì hoãn {stall}). Giữ nhịp hiện tại là phần thưởng lớn nhất. Đừng tăng tốc, hãy giữ cho đường đi không lệch.',
      actions: [
        'Hôm nay chọn bước tiếp theo cho việc đang làm.',
        'Ghi một kết quả của năm qua thành một con số.',
        'Mỗi tuần một lần, mười phút: ghi lại tuần này đi đến đâu.'
      ]
    }
  }
};
