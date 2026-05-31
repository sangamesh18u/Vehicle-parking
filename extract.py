import sys
import PyPDF2

def extract_text(pdf_path):
    with open(pdf_path, 'rb') as file:
        reader = PyPDF2.PdfReader(file)
        text = ""
        for page_num in range(len(reader.pages)):
            page = reader.pages[page_num]
            text += page.extract_text() + "\n"
        return text

if __name__ == "__main__":
    pdf_path = sys.argv[1]
    with open("output_utf8.txt", "w", encoding="utf-8") as out:
        out.write(extract_text(pdf_path))
