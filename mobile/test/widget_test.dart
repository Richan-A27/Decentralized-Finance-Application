import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/main.dart';

void main() {
  testWidgets('Paisa Finance App smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const PaisaFinanceApp());
    expect(find.text('Paisa Finance'), findsOneWidget);
  });
}
