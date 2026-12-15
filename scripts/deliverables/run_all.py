"""
Pipeline Tự động Xuất Trọn bộ 3 Thành phẩm Nộp bài & Thuyết trình cho Nhóm 9 (CNTT 18-03 - Đại học Đại Nam):
1. deliverables/SmartTravel_AI_ERP_Demo_Nhom9.mp4
2. deliverables/SmartTravel_AI_ERP_ThuyetTrinh_Nhom9.pptx
3. deliverables/Anh_Bao_Cao_Nhom9.png
"""
import asyncio
from step1_generate_tts import build_all_voiceovers
from step2_capture_live import run_capture_pipeline
from step3_compose_media import compose_final_deliverables
from step4_build_pptx import build_presentation
from step5_verify_all import verify_all_deliverables


def main():
    asyncio.run(build_all_voiceovers())
    run_capture_pipeline()
    compose_final_deliverables()
    build_presentation()
    verify_all_deliverables()


if __name__ == "__main__":
    main()
